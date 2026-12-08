// Автоприйняття черги модерації нейромережею (MATCH-03, P3).
//
// Кожна картка з пропозиціями SUGGESTED порівнюється з ≤ 5 картками фасування кожного
// кандидата з інших мереж; приймається єдиний кандидат з P ≥ порогу без конфлікту правил,
// з тієї самої країни й без вето (neuralAccept). Модель — з MATCHING_MODEL_DIR.
//
// Запуск: bun scripts/neural-accept.ts
//   [--labels a.jsonl,b.jsonl]  лише читання: точність і повнота на розмітці, окремо для кожного файлу
//   [--out accepts.csv]         сухий прогін по всій черзі (за замовчуванням), прийняті — у CSV
//   [--write]                   записати прийняття (правило neural на /admin/rules має бути увімкнене)
//   [--revert [--since ISO]]    повернути картки NEURAL у зіставлення (пара не відхиляється)
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { readFileSync, writeFileSync } from 'node:fs';
import { PrismaClient } from '../src/generated/prisma/client';
import { MATCHING_REQUESTS_QUEUE } from '@repo/contracts';
import {
  applyOverrides,
  brandKey,
  buildIdf,
  CatalogIndex,
  learnVariations,
  prepareListings,
  variationGroup,
} from '@repo/matching';
import { createRedis } from '../src/redis';
import { ruleSwitches } from '../src/modules/catalog/matching/rule-hits';
import { NeuralScorer } from '../src/modules/catalog/matching/neural/neural-scorer';
import {
  NeuralDecision,
  neuralDecisions,
  revertNeural,
  unknownWords,
  writeNeural,
} from '../src/modules/catalog/matching/neural/neural-queue';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
/** Карток за один виклик моделі — щоб бачити поступ */
const CHUNK = 300;

async function requestMatching() {
  const redis = createRedis();
  try {
    await redis.lpush(MATCHING_REQUESTS_QUEUE, new Date().toISOString());
  } finally {
    redis.disconnect();
  }
}

type Label = 'same' | 'diff' | 'unsure';

/** Остання мітка для кожного id перемагає; «не знаю» не рахується */
function readLabels(path: string): Map<string, Label> {
  const labels = new Map<string, Label>();
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const row = JSON.parse(line) as { id?: unknown; label?: unknown };
    if (
      typeof row.id === 'string' &&
      (row.label === 'same' || row.label === 'diff' || row.label === 'unsure')
    ) {
      labels.set(row.id, row.label);
    }
  }
  for (const [id, label] of labels) if (label === 'unsure') labels.delete(id);
  return labels;
}

/** 95 % довірчий інтервал Вілсона для частки k / n */
function wilson(k: number, n: number): [number, number] {
  if (n === 0) return [0, 1];
  const z = 1.96;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z / d) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [c - h, c + h];
}

const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
const csv = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

async function main() {
  if (process.argv.includes('--revert')) {
    const sinceArg = arg('--since');
    const since = sinceArg ? new Date(sinceArg) : undefined;
    if (since && Number.isNaN(since.getTime())) {
      throw new Error(`--since: очікується дата ISO, а не "${sinceArg}"`);
    }
    const reverted = await revertNeural(prisma, since);
    if (reverted > 0) await requestMatching();
    console.log(
      `Повернуто в зіставлення карток NEURAL: ${reverted}${reverted ? '. Запит на зіставлення поставлено (працює воркер).' : ''}`,
    );
    return;
  }

  const labelFiles = arg('--labels')?.split(',') ?? [];
  const write = process.argv.includes('--write');
  if (write && labelFiles.length) {
    throw new Error('--write і --labels разом не запускаються');
  }
  const switches = ruleSwitches(
    await prisma.matchingRule.findMany({
      select: { key: true, enabled: true },
    }),
  );
  if (write && switches.neural === false) {
    throw new Error(
      'Правило neural вимкнено на /admin/rules — запис відхилено',
    );
  }
  const dir = process.env.MATCHING_MODEL_DIR;
  if (!dir) throw new Error('MATCHING_MODEL_DIR не задано');
  const threads = process.env.MATCHING_MODEL_THREADS;
  const scorer = new NeuralScorer(dir, threads ? Number(threads) : undefined);
  const bundle = await scorer.bundle();
  if (!bundle) {
    process.exitCode = 1;
    return;
  }

  // Ознаки, IDF, варіації й перемикачі правил — як у воркері (recheck-review.ts)
  const rows = await prisma.listing.findMany({
    select: {
      id: true,
      chainId: true,
      rawName: true,
      rawBrand: true,
      barcodes: true,
      measure: true,
      netQuantity: true,
      packCount: true,
      isWeighted: true,
      delistedAt: true,
      chain: { select: { countryCode: true, slug: true } },
    },
  });
  const { inputs, vocabulary } = prepareListings(
    rows.map((r) => ({
      ...r,
      country: r.chain.countryCode,
      netQuantity: r.netQuantity === null ? null : Number(r.netQuantity),
    })),
    new Map(
      (
        await prisma.brandAlias.findMany({
          select: { alias: true, brand: { select: { slug: true } } },
        })
      ).map((a) => [a.alias, a.brand.slug]),
    ),
  );
  const index = new CatalogIndex();
  for (const [country, docs] of vocabulary) {
    index.setIdf(country, buildIdf(docs));
  }
  index.setVariations(
    applyOverrides(
      learnVariations(
        rows
          .filter((r) => r.delistedAt === null)
          .map((r) => {
            const l = inputs.get(r.id)!;
            return {
              chainId: l.chainId,
              group: variationGroup(brandKey(r.rawBrand), l.quantity),
              tokens: l.features.tokens.map((t) => t.norm),
              barcodes: l.barcodes,
            };
          }),
      ),
      await prisma.variationOverride.findMany(),
    ),
  );
  index.setRules(switches);
  const rawNames = new Map(rows.map((r) => [r.id, r.rawName]));
  const slugs = new Map(rows.map((r) => [r.id, r.chain.slug]));

  // Картки фасування — тим самим запитом, що й у лабораторії (lab-nn-dataset.ts)
  const suggested = await prisma.matchCandidate.findMany({
    where: { status: 'SUGGESTED', variantId: { not: null } },
    select: {
      id: true,
      listingId: true,
      variantId: true,
      variant: { select: { listings: { select: { id: true } } } },
    },
  });
  const variantListings = new Map(
    suggested.map((c) => [c.variantId!, c.variant!.listings.map((l) => l.id)]),
  );
  const labels = labelFiles.map((path) => ({ path, labels: readLabels(path) }));
  const labelled = new Set(labels.flatMap((l) => [...l.labels.keys()]));
  // З розміткою — лише картки з розміченим кандидатом, але з усіма їхніми кандидатами
  const listingIds = new Set(
    suggested
      .filter((c) => !labelFiles.length || labelled.has(c.id))
      .map((c) => c.listingId),
  );
  const candidates = suggested
    .filter((c) => listingIds.has(c.listingId))
    .map((c) => ({
      id: c.id,
      listingId: c.listingId,
      variantId: c.variantId!,
    }));

  const started = Date.now();
  const ids = [...listingIds];
  const decisions: NeuralDecision[] = [];
  for (let i = 0; i < ids.length; i += CHUNK) {
    const part = new Set(ids.slice(i, i + CHUNK));
    decisions.push(
      ...(await neuralDecisions({
        candidates: candidates.filter((c) => part.has(c.listingId)),
        inputs,
        rawNames,
        variantListings,
        index,
        lexicon: bundle.lexicon,
        accept: bundle.accept,
        score: async (pairs) => (await scorer.score(pairs))!,
      })),
    );
    console.log(
      `  ${Math.min(i + CHUNK, ids.length)} / ${ids.length} карток, ${((Date.now() - started) / 1000).toFixed(0)} с`,
    );
  }
  const seconds = (Date.now() - started) / 1000;

  if (labelFiles.length) {
    const chosen = new Map(
      decisions.flatMap((d) => (d.accepted ? [[d.accepted.id, d]] : [])),
    );
    const live = new Set(candidates.map((c) => c.id));
    for (const { path, labels: file } of labels) {
      const covered = [...file].filter(([id]) => live.has(id));
      const same = covered.filter(([, l]) => l === 'same').length;
      const accepted = covered.filter(([id]) => chosen.has(id));
      const right = accepted.filter(([, l]) => l === 'same').length;
      const [lo, hi] = wilson(right, accepted.length);
      console.log(`\n${path}`);
      console.log(
        `  розмічено (без «не знаю»): ${file.size}, ще в черзі: ${covered.length} (${pct(covered.length / file.size)})`,
      );
      console.log(
        `  прийнято: ${accepted.length}, з них «той самий»: ${right}, точність ${pct(right / (accepted.length || 1))} (95 % ДІ ${pct(lo)}–${pct(hi)})`,
      );
      console.log(
        `  повнота щодо «той самий» у черзі: ${right} / ${same} (${pct(right / (same || 1))})`,
      );
      for (const [id] of accepted.filter(([, l]) => l === 'diff')) {
        const d = chosen.get(id)!;
        console.log(
          `  хибне: ${rawNames.get(d.listingId)} ⟷ ${rawNames.get(d.accepted!.peerId)} (P ${d.accepted!.p.toFixed(3)})`,
        );
      }
    }
    console.log(`\nЧас: ${seconds.toFixed(0)} с на ${ids.length} карток`);
    return;
  }

  // Сухий прогін: підсумок по країнах і причинах
  const countries = new Map<string, Map<string, number>>();
  for (const d of decisions) {
    const c = countries.get(d.country) ?? new Map<string, number>();
    const key = d.accepted ? 'accepted' : d.reason!;
    c.set(key, (c.get(key) ?? 0) + 1);
    countries.set(d.country, c);
  }
  for (const [country, counts] of countries) {
    const total = [...counts.values()].reduce((s, n) => s + n, 0);
    console.log(
      `${country}: карток ${total}, прийнято ${counts.get('accepted') ?? 0}; ${[
        ...counts,
      ]
        .filter(([k]) => k !== 'accepted')
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${k} ${n}`)
        .join(', ')}`,
    );
  }
  let words = 0;
  let unknown = 0;
  for (const d of decisions) {
    for (const id of [d.listingId, ...d.candidates.map((c) => c.peerId)]) {
      const u = unknownWords(inputs.get(id)!, bundle.lexicon);
      words += u.words;
      unknown += u.unknown;
    }
  }
  console.log(
    `Слів поза словником: ${unknown} / ${words} (${pct(unknown / (words || 1))})`,
  );
  console.log(
    `Час: ${seconds.toFixed(0)} с, ${((seconds * 1000) / (ids.length || 1)).toFixed(0)} мс на картку`,
  );

  const accepted = decisions.filter((d) => d.accepted);
  const out = arg('--out');
  if (out) {
    writeFileSync(
      out,
      [
        'listing,candidate,variant,country,p,chain,name,peer_chain,peer_name',
        ...accepted.map((d) => {
          const c = d.accepted!;
          return [
            d.listingId,
            c.id,
            c.variantId,
            d.country,
            c.p.toFixed(4),
            slugs.get(d.listingId)!,
            rawNames.get(d.listingId)!,
            slugs.get(c.peerId)!,
            rawNames.get(c.peerId)!,
          ]
            .map(csv)
            .join(',');
        }),
      ].join('\n'),
    );
    console.log(`Прийняті: ${out}`);
  }
  if (!write) {
    console.log('\nСухий прогін. З --write прийняття буде записано.');
    return;
  }

  let written = 0;
  for (const d of accepted) {
    const c = d.accepted!;
    if (
      await writeNeural(prisma, {
        listingId: d.listingId,
        candidateId: c.id,
        variantId: c.variantId,
        p: c.p,
      })
    ) {
      written++;
    }
  }
  if (written > 0) await requestMatching();
  console.log(
    `\nЗаписано: ${written}, пропущено (уже вирішено або чужий штрихкод): ${accepted.length - written}. Ключі допише воркер.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
