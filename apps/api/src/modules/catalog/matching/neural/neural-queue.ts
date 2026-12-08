import type { CatalogIndex, ListingInput, NeuralLexicon } from '@repo/matching';
import {
  modelText,
  quantityKey,
  nameSlots,
  neuralAccept,
  NeuralCandidate,
  NeuralReject,
  neuralVeto,
} from '@repo/matching';
import type { PrismaClient } from '../../../../generated/prisma/client';
import { claim, StaleListing } from '../matching.service';

/** Карток фасування з інших мереж, з якими порівнюється картка черги (як у лабораторії) */
export const NEURAL_PEERS = 5;

/** Кандидат черги з полями найкращої за мережею картки фасування */
export interface ScoredCandidate extends NeuralCandidate {
  id: string;
  variantId: string;
  /** Найкраща картка фасування */
  peerId: string;
}

export interface NeuralDecision {
  listingId: string;
  country: string;
  /** Усі кандидати картки, що мали з чим порівнювати */
  candidates: ScoredCandidate[];
  accepted: ScoredCandidate | null;
  reason: NeuralReject | null;
}

export interface QueueInput {
  /** SUGGESTED-кандидати з фасуванням */
  candidates: { id: string; listingId: string; variantId: string }[];
  /** Ознаки всіх карток (prepareListings) */
  inputs: Map<string, ListingInput>;
  rawNames: Map<string, string>;
  /** Картки фасування в тому порядку, у якому їх брала лабораторія */
  variantListings: Map<string, string[]>;
  index: Pick<CatalogIndex, 'conflict'>;
  lexicon: NeuralLexicon;
  accept: number;
  score: (pairs: { a: string; b: string }[]) => Promise<number[]>;
}

/**
 * Рішення нейромережі для карток черги (MATCH-03): кожен кандидат — найбільша P по
 * ≤ 5 картках його фасування з інших мереж; конфлікт, країна, вето й штрихкоди — з цієї
 * найкращої картки; далі `neuralAccept` по всіх кандидатах картки.
 */
export async function neuralDecisions(
  q: QueueInput,
): Promise<NeuralDecision[]> {
  const texts = new Map<string, { slots: string; text: string }>();
  const textOf = (id: string) => {
    let t = texts.get(id);
    if (!t) {
      const raw = q.rawNames.get(id) ?? '';
      const slots = nameSlots({ ...q.inputs.get(id)!, name: raw }, q.lexicon);
      texts.set(id, (t = { slots, text: modelText(raw, slots) }));
    }
    return t;
  };

  const byListing = new Map<string, QueueInput['candidates']>();
  for (const c of q.candidates) {
    if (!q.inputs.has(c.listingId)) continue;
    byListing.set(c.listingId, [...(byListing.get(c.listingId) ?? []), c]);
  }

  // Усі пари одним викликом: скорер сам ділить їх на пакети
  const pairs: { candidate: string; a: string; b: string }[] = [];
  for (const [listingId, candidates] of byListing) {
    const a = q.inputs.get(listingId)!;
    for (const c of candidates) {
      const peers = (q.variantListings.get(c.variantId) ?? [])
        .map((id) => q.inputs.get(id))
        .filter((b): b is ListingInput => !!b && b.chainId !== a.chainId)
        .slice(0, NEURAL_PEERS);
      for (const b of peers) pairs.push({ candidate: c.id, a: a.id, b: b.id });
    }
  }
  const p = await q.score(
    pairs.map((x) => ({ a: textOf(x.a).text, b: textOf(x.b).text })),
  );
  const best = new Map<string, { b: string; p: number }>();
  pairs.forEach((x, i) => {
    const cur = best.get(x.candidate);
    if (!cur || p[i] > cur.p) best.set(x.candidate, { b: x.b, p: p[i] });
  });

  return [...byListing].map(([listingId, candidates]) => {
    const a = q.inputs.get(listingId)!;
    const scored = candidates.flatMap((c): ScoredCandidate[] => {
      const top = best.get(c.id);
      if (!top) return [];
      const b = q.inputs.get(top.b)!;
      return [
        {
          id: c.id,
          variantId: c.variantId,
          peerId: b.id,
          p: top.p,
          conflict:
            q.index.conflict(a.features, b.features, a.country) !== null,
          sameCountry: a.country === b.country,
          veto: neuralVeto(textOf(a.id).slots, textOf(b.id).slots),
          quantityMismatch: quantityKey(a.quantity) !== quantityKey(b.quantity),
          barcodeMismatch:
            a.barcodes.length > 0 &&
            b.barcodes.length > 0 &&
            !a.barcodes.some((g) => b.barcodes.includes(g)),
        },
      ];
    });
    const result = neuralAccept(scored, { accept: q.accept });
    return {
      listingId,
      country: a.country,
      candidates: scored,
      accepted: result.candidate,
      reason: result.candidate ? null : result.reason,
    };
  });
}

/** Слова назви поза словником моделі (числа не рахуються, як у nameSlots) */
export function unknownWords(
  listing: ListingInput,
  lexicon: NeuralLexicon,
): { words: number; unknown: number } {
  let words = 0;
  let unknown = 0;
  for (const token of listing.features.tokens) {
    const t = token.surface.replace(/[\t\r\n|]+/g, ' ').trim();
    if (!t || /^[\p{Nd}.,%]+$/u.test(t)) continue;
    words++;
    if (!lexicon[`${listing.country}|${t.toLowerCase()}`]) unknown++;
  }
  return { words, unknown };
}

type Db = Pick<PrismaClient, '$transaction' | 'listing'>;

/**
 * Записує автоприйняття однієї картки, як автоматичне FUZZY-зіставлення воркера:
 * картка в фасуванні (NEURAL, matchScore = P), її штрихкоди — у фасування, пропозиції
 * черги видаляються, спрацювання правила `neural`. Ключі пошуку допише syncKeys.
 * false — картку вже вирішено (модератор встиг) або її штрихкод належить іншому фасуванню.
 */
export async function writeNeural(
  prisma: Db,
  accept: {
    listingId: string;
    candidateId: string;
    variantId: string;
    p: number;
  },
  now = new Date(),
): Promise<boolean> {
  try {
    await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findUniqueOrThrow({
        where: { id: accept.listingId },
        select: { barcodes: true, chain: { select: { slug: true } } },
      });
      const [suggested, foreign] = await Promise.all([
        tx.matchCandidate.count({
          where: { id: accept.candidateId, status: 'SUGGESTED' },
        }),
        tx.barcode.count({
          where: {
            gtin: { in: listing.barcodes },
            variantId: { not: accept.variantId },
          },
        }),
      ]);
      if (suggested === 0 || foreign > 0) throw new Skip();
      await claim(tx, accept.listingId, {
        variantId: accept.variantId,
        matchStatus: 'AUTO_MATCHED',
        matchMethod: 'NEURAL',
        matchScore: accept.p,
        matchedAt: now,
      });
      await tx.barcode.createMany({
        data: listing.barcodes.map((gtin) => ({
          gtin,
          variantId: accept.variantId,
          source: listing.chain.slug,
        })),
        skipDuplicates: true,
      });
      await tx.matchCandidate.deleteMany({
        where: { listingId: accept.listingId, status: 'SUGGESTED' },
      });
      await tx.matchRuleHit.create({
        data: {
          rule: 'neural',
          listingId: accept.listingId,
          decision: 'fuzzy',
        },
      });
    });
    return true;
  } catch (error) {
    // StaleListing з claim: картку вже зіставлено
    if (error instanceof Skip || error instanceof StaleListing) return false;
    throw error;
  }
}

class Skip extends Error {}

/**
 * Відкат автоприйнять: картки NEURAL (з `since`) знову без фасування й без рішення —
 * пара не відхиляється, воркер вирішить картку заново. Прибираються ключі картки й
 * штрихкоди, які вона принесла, якщо їх не має інша картка фасування (як undoMatch).
 */
export async function revertNeural(prisma: Db, since?: Date): Promise<number> {
  const listings = await prisma.listing.findMany({
    where: {
      matchMethod: 'NEURAL',
      ...(since && { matchedAt: { gte: since } }),
    },
    select: {
      id: true,
      variantId: true,
      barcodes: true,
      chain: { select: { slug: true } },
    },
  });
  let reverted = 0;
  for (const listing of listings) {
    const variantId = listing.variantId!;
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.listing.updateMany({
        where: { id: listing.id, matchMethod: 'NEURAL', variantId },
        data: {
          variantId: null,
          matchStatus: 'PENDING',
          matchMethod: null,
          matchScore: null,
          matchedAt: null,
        },
      });
      if (count === 0) return;
      reverted++;
      await tx.matchKey.deleteMany({ where: { listingId: listing.id } });
      const others = await tx.listing.findMany({
        where: { variantId },
        select: { barcodes: true },
      });
      const kept = new Set(others.flatMap((o) => o.barcodes));
      await tx.barcode.deleteMany({
        where: {
          variantId,
          source: listing.chain.slug,
          gtin: { in: listing.barcodes.filter((g) => !kept.has(g)) },
        },
      });
    });
  }
  return reverted;
}
