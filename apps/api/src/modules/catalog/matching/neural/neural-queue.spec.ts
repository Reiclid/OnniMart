import { prepareListings } from '@repo/matching';
import { neuralDecisions, unknownWords } from './neural-queue';

const row = (
  id: string,
  chainId: string,
  rawName: string,
  barcodes: string[] = [],
) => ({
  id,
  chainId,
  country: 'UA',
  rawName,
  rawBrand: 'Галичина',
  barcodes,
  measure: 'MASS' as const,
  netQuantity: 300,
  packCount: 1,
  isWeighted: false,
});

const ROWS = [
  row('a1', 'novus', 'Йогурт Галичина полуниця 2,5% 300г'),
  row('n2', 'novus', 'Йогурт Галичина полуниця 2,5% 300г пет'),
  row('s1', 'silpo', 'Йогурт Галичина полуничний 2,5% 300 г'),
  row('u1', 'auchan', 'Йогурт Галичина полуниця 300г'),
  row('s2', 'silpo', 'Йогурт Галичина персик 2,5% 300г'),
  row('a2', 'silpo', 'Йогурт Галичина чорниця 2,5% 300г', ['4820000000011']),
  row('u2', 'auchan', 'Йогурт Галичина чорниця 300г', ['4820000000028']),
];
const { inputs } = prepareListings(ROWS);
const rawNames = new Map(ROWS.map((r) => [r.id, r.rawName]));

describe('neuralDecisions', () => {
  it('P кандидата — максимум по картках інших мереж; приймається єдиний, що пройшов', async () => {
    const seen: string[] = [];
    const decisions = await neuralDecisions({
      candidates: [
        { id: 'c1', listingId: 'a1', variantId: 'v1' },
        { id: 'c2', listingId: 'a1', variantId: 'v2' },
        { id: 'c3', listingId: 'a2', variantId: 'v3' },
      ],
      inputs,
      rawNames,
      variantListings: new Map([
        ['v1', ['n2', 's1', 'u1']],
        ['v2', ['s2']],
        ['v3', ['u2']],
      ]),
      index: {
        conflict: (_a, b) =>
          b === inputs.get('s2')!.features ? 'flavor' : null,
      },
      lexicon: {},
      accept: 0.95,
      score: (pairs) => {
        seen.push(...pairs.map((p) => p.b));
        return Promise.resolve(
          pairs.map(({ b }) =>
            b.startsWith('Йогурт Галичина полуниця 300г')
              ? 0.99
              : b.includes('полуничний')
                ? 0.97
                : 0.96,
          ),
        );
      },
    });
    // Картка тієї самої мережі (n2) не порівнюється
    expect(seen.some((b) => b.includes(' пет'))).toBe(false);
    const [first, second] = decisions;
    expect(first.accepted).toMatchObject({ id: 'c1', peerId: 'u1', p: 0.99 });
    expect(first.candidates.find((c) => c.id === 'c2')).toMatchObject({
      conflict: true,
    });
    // Різні штрихкоди — модератору
    expect(second).toMatchObject({ accepted: null, reason: 'barcodeMismatch' });
  });

  it('у фасуванні лише картки тієї самої мережі — порожньо', async () => {
    const [d] = await neuralDecisions({
      candidates: [{ id: 'c1', listingId: 'a1', variantId: 'v1' }],
      inputs,
      rawNames,
      variantListings: new Map([['v1', ['n2']]]),
      index: { conflict: () => null },
      lexicon: {},
      accept: 0.95,
      score: (pairs) => Promise.resolve(pairs.map(() => 1)),
    });
    expect(d).toMatchObject({
      accepted: null,
      reason: 'empty',
      candidates: [],
    });
  });

  it('інше фасування кандидата (застаріла пропозиція) — модератору', async () => {
    const rows = [
      {
        ...row('t1', 'novus', 'Стегно куряче Наша Ряба ~1,1кг'),
        measure: 'MASS' as const,
        netQuantity: 1100,
        isWeighted: true,
      },
      {
        ...row('t2', 'silpo', 'Стегно куряче Наша Ряба ~1кг'),
        measure: 'MASS' as const,
        netQuantity: 1000,
        isWeighted: true,
      },
    ];
    const prepared = prepareListings(rows).inputs;
    const [d] = await neuralDecisions({
      candidates: [{ id: 'c1', listingId: 't1', variantId: 'v1' }],
      inputs: prepared,
      rawNames: new Map(rows.map((r) => [r.id, r.rawName])),
      variantListings: new Map([['v1', ['t2']]]),
      index: { conflict: () => null },
      lexicon: {},
      accept: 0.95,
      score: (pairs) => Promise.resolve(pairs.map(() => 1)),
    });
    expect(d).toMatchObject({ accepted: null, reason: 'quantity' });
  });

  it('слова поза словником без чисел', () => {
    const u = unknownWords(inputs.get('a1')!, {
      'UA|йогурт': ['type', 'yogurt'],
    });
    expect(u.unknown).toBe(u.words - 1);
  });
});
