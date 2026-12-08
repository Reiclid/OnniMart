import { Logger } from '@nestjs/common';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NeuralRuntime, NeuralScorer } from './neural-scorer';

function bundleDir(manifest: object = { max_len: 128, accept: 0.95 }) {
  const dir = mkdtempSync(join(tmpdir(), 'neural-'));
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
  writeFileSync(
    join(dir, 'lexicon.json'),
    JSON.stringify({ 'UA|йогурт': ['type', 'yogurt'] }),
  );
  return dir;
}

/** Токен — довжина слова; логіт рядка — перший токен A мінус перший токен B */
function runtime(calls: { dims: [number, number]; ids: bigint[] }[]) {
  const fake: NeuralRuntime = {
    tokenizer: () =>
      Promise.resolve((text: string) => text.split(' ').map((w) => w.length)),
    model: (_path, threads) => {
      calls.push({ dims: [threads ?? 0, 0], ids: [] });
      return Promise.resolve((ids, _mask, dims) => {
        calls.push({ dims, ids: [...ids] });
        const out = new Float32Array(dims[0]);
        for (let i = 0; i < dims[0]; i++) {
          const row = ids.slice(i * dims[1], (i + 1) * dims[1]);
          const b = row.indexOf(2n) + 2; // після </s></s>
          out[i] = Number(row[1]) - Number(row[b]);
        }
        return Promise.resolve(out);
      });
    },
  };
  return fake;
}

describe('NeuralScorer', () => {
  beforeAll(() => Logger.overrideLogger(false));

  it('P — сигмоїда середнього логіта обох порядків; пакети по 16 послідовностей', async () => {
    const calls: { dims: [number, number]; ids: bigint[] }[] = [];
    const scorer = new NeuralScorer(bundleDir(), 4, runtime(calls));
    const pairs = Array.from({ length: 9 }, (_, i) => ({
      a: 'x'.repeat(i + 3), // токени 3…11: не збігаються зі службовими 0–2
      b: 'yyyyy',
    }));
    const p = await scorer.score(pairs);
    // (a, b) і (b, a) дають протилежні логіти — середнє 0
    expect(p).toEqual(Array.from({ length: 9 }, () => 0.5));
    expect(calls[0].dims[0]).toBe(4); // MATCHING_MODEL_THREADS
    expect(calls.slice(1).map((c) => c.dims[0])).toEqual([16, 2]);
    // <s> A </s></s> B </s> в обох порядках
    expect(calls[2].ids).toEqual([
      0n,
      11n,
      2n,
      2n,
      5n,
      2n,
      0n,
      5n,
      2n,
      2n,
      11n,
      2n,
    ]);
  });

  it('набір завантажується один раз; словник і поріг — з набору', async () => {
    const calls: { dims: [number, number]; ids: bigint[] }[] = [];
    const scorer = new NeuralScorer(
      bundleDir({ max_len: 64, accept: 0.97 }),
      undefined,
      runtime(calls),
    );
    await scorer.score([{ a: 'a', b: 'b' }]);
    const bundle = await scorer.bundle();
    expect(bundle).toMatchObject({ maxLen: 64, accept: 0.97 });
    expect(bundle!.lexicon['UA|йогурт']).toEqual(['type', 'yogurt']);
    expect(calls.filter((c) => c.ids.length === 0)).toHaveLength(1);
  });

  it('немає набору або він зіпсований — недоступна, без винятку', async () => {
    const missing = new NeuralScorer(join(tmpdir(), 'немає-такого'));
    expect(await missing.score([{ a: 'a', b: 'b' }])).toBeNull();
    const broken = new NeuralScorer(
      bundleDir({ max_len: 'x' }),
      1,
      runtime([]),
    );
    expect(await broken.bundle()).toBeNull();
  });
});
