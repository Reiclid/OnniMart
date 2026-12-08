import type { QuantityInfo } from './catalog-index';
import { extractFeatures } from './features';
import {
  modelText,
  nameSlots,
  pairInputIds,
  neuralAccept,
  NeuralCandidate,
  NeuralLexicon,
  neuralVeto,
  quantityText,
} from './neural';

/** Записи з lexicon.json (ml/nn-match/export_lexicon.py) для слів назв нижче */
const LEXICON: NeuralLexicon = {
  'UA|манго': ['variation', 'manga'],
  'UA|сушене': ['process', 'dried'],
  'UA|сушений': ['process', 'dried'],
  'UA|батон': ['type', 'baton'],
  'UA|пшеничний': ['variation', 'wheat'],
  'UA|нарізаний': ['process', 'sliced'],
  'UA|йогурт': ['type', 'yogurt'],
  'UA|полуниця': ['variation', 'strawberries'],
  'UA|банан': ['variation', 'banana'],
  'UA|філе': ['process', 'perk'],
  'UA|куряче': ['variation', 'chicken'],
  'UA|охолоджене': ['process', 'chilly'],
  'UA|фасований': ['noise', 'фасований'],
};

const grams = (netQuantity: number, packCount = 1): QuantityInfo => ({
  measure: 'MASS',
  netQuantity,
  packCount,
  isWeighted: false,
});

const slotsOf = (
  name: string,
  brand: string | null,
  quantity: QuantityInfo,
  lexicon = LEXICON,
) =>
  nameSlots(
    { name, country: 'UA', quantity, features: extractFeatures(name, brand) },
    lexicon,
  );

// Очікувані рядки — слоти тих самих карток у лабораторії (out/both_vary2/review_pred.parquet)
const MANGO_FEELS = slotsOf(
  'Манго Feels good сушене',
  'Feels good',
  grams(150),
);
const MANGO = slotsOf('Манго сушений 150 г', null, grams(150));
const BATON = slotsOf('Батон Київхліб Пшеничний 500г', 'Київхліб', grams(500));
const BATON_SLICED = slotsOf(
  'Батон Київхліб Пшеничний нарізаний 500г',
  'Київхліб',
  grams(500),
);
const PRINGLES_JALAPENO =
  'type: chips cheese | brand: pringles | variation: potato japenyo mexico | process:  | other:  | 165 g';
const PRINGLES_CHEESE =
  'type: chips cheese | brand: pringles | variation:  | process:  | other:  | 165 g';

describe('nameSlots', () => {
  it('слоти як у лабораторії: бренд, варіація, обробка, фасування', () => {
    expect(MANGO_FEELS).toBe(
      'type:  | brand: feels-good | variation: manga | process: dried | other:  | 150 g',
    );
    expect(MANGO).toBe(
      'type:  | brand: - | variation: manga | process: dried | other:  | 150 g',
    );
    expect(BATON_SLICED).toBe(
      'type: bread baton | brand: kyivkhlib | variation: wheat | process: sliced | other:  | 500 g',
    );
  });

  it('поняття йде першим у тип, ознаки — за ключем', () => {
    expect(
      slotsOf('Йогурт Milupa Полуниця-Банан 2,1% 207г', 'Milupa', grams(207)),
    ).toBe(
      'type: yogurt | brand: milupa | variation: strawberries banana | process:  | other:  | attrs: percent=2.1 | 207 g',
    );
  });

  it('вагова картка: "weighted per kg", повтор слова — один раз', () => {
    expect(
      slotsOf('Філе куряче Наша Ряба охолоджене ~1кг', 'Наша Ряба', {
        ...grams(1000),
        isWeighted: true,
      }),
    ).toBe(
      'type: chicken | brand: nasha-riaba | variation: chicken | process: perk chilly | other:  | weighted per kg',
    );
  });

  it('невідоме слово — other у нижньому регістрі, шум відкидається', () => {
    expect(slotsOf('Манго сушений фасований', null, grams(150), {})).toBe(
      'type:  | brand: - | variation:  | process:  | other: манго сушений фасований | 150 g',
    );
    expect(slotsOf('Манго сушений фасований', null, grams(150))).toBe(MANGO);
  });

  it('число — в other без словника', () => {
    const features = extractFeatures('Манго сушений', null);
    features.tokens.push({ norm: '2,5', surface: '2,5' });
    expect(
      nameSlots(
        {
          name: 'Манго сушений',
          country: 'UA',
          quantity: grams(150),
          features,
        },
        { 'UA|2,5': ['noise', 'x'], ...LEXICON },
      ),
    ).toBe(
      'type:  | brand: - | variation: manga | process: dried | other: 2,5 | 150 g',
    );
  });
});

describe('quantityText (qty_text зі slots.py)', () => {
  it.each([
    ['MASS:400:1', '400 g'],
    ['VOLUME:500:6', '6 x 500 ml'],
    ['COUNT:10:1', '10 pcs'],
    ['MASS:1000:1:w', 'weighted per kg'],
    ['VOLUME:1000:1:w', 'weighted per l'],
    ['MASS:1000000:1', '1e+06 g'],
    ['MASS:1234567:1', '1.23457e+06 g'],
    ['none', ''],
    ['COUNT', ''],
    ['MASS:400', ''],
  ])('%s → "%s"', (key, text) => {
    expect(quantityText(key)).toBe(text);
  });
});

describe('modelText', () => {
  it('назва без переносів і слоти через " || "', () => {
    expect(modelText(' Манго сушений\t150 г\n', MANGO)).toBe(
      `Манго сушений 150 г || ${MANGO}`,
    );
  });
});

describe('neuralVeto', () => {
  it('бренд лише з одного боку: «Манго Feels good» / «Манго сушений»', () => {
    expect(neuralVeto(MANGO_FEELS, MANGO)).toEqual(['brand']);
  });

  it('нарізаний / цілий', () => {
    expect(neuralVeto(BATON, BATON_SLICED)).toEqual(['process']);
  });

  it('смак лише з одного боку: Pringles з халапеньйо / просто з сиром', () => {
    expect(neuralVeto(PRINGLES_JALAPENO, PRINGLES_CHEESE)).toEqual([
      'variation',
    ]);
  });

  it('той самий товар — без вето, різні смаки з обох боків — теж', () => {
    expect(neuralVeto(MANGO, MANGO)).toEqual([]);
    expect(
      neuralVeto(
        PRINGLES_JALAPENO,
        PRINGLES_JALAPENO.replace('potato japenyo mexico', 'sour cream'),
      ),
    ).toEqual([]);
  });
});

describe('neuralAccept', () => {
  const ok = (over: Partial<NeuralCandidate> & { id: string }) => ({
    p: 0.99,
    conflict: false,
    sameCountry: true,
    veto: [],
    ...over,
  });

  it('єдиний кандидат з P ≥ 0,95 без вето — приймається', () => {
    const a = ok({ id: 'a' });
    expect(neuralAccept([a, ok({ id: 'b', p: 0.5 })])).toEqual({
      candidate: a,
    });
  });

  it('двоє проходять — людині', () => {
    expect(neuralAccept([ok({ id: 'a' }), ok({ id: 'b', p: 0.96 })])).toEqual({
      candidate: null,
      reason: 'several',
    });
  });

  it('конфлікт, інша країна, вето, низька P — причина найкращого кандидата', () => {
    expect(neuralAccept([ok({ id: 'a', conflict: true })])).toEqual({
      candidate: null,
      reason: 'conflict',
    });
    expect(neuralAccept([ok({ id: 'a', sameCountry: false })])).toEqual({
      candidate: null,
      reason: 'country',
    });
    expect(neuralAccept([ok({ id: 'a', veto: ['brand'] })])).toEqual({
      candidate: null,
      reason: 'veto',
    });
    expect(neuralAccept([ok({ id: 'a', p: 0.9 })])).toEqual({
      candidate: null,
      reason: 'low',
    });
    expect(neuralAccept([ok({ id: 'a', quantityMismatch: true })])).toEqual({
      candidate: null,
      reason: 'quantity',
    });
    expect(neuralAccept([])).toEqual({ candidate: null, reason: 'empty' });
  });

  it('різні штрихкоди пропускаються, поріг налаштовується', () => {
    const b = ok({ id: 'b', p: 0.96 });
    expect(neuralAccept([ok({ id: 'a', barcodeMismatch: true }), b])).toEqual({
      candidate: b,
    });
    expect(neuralAccept([b], { accept: 0.97 })).toEqual({
      candidate: null,
      reason: 'low',
    });
  });
});

describe('pairInputIds', () => {
  const ids = (n: number, from = 100) =>
    Array.from({ length: n }, (_, i) => from + i);

  it('коротка пара — без обрізання, <s> A </s></s> B </s>', () => {
    expect(pairInputIds([5, 6], [7], 128)).toEqual([0, 5, 6, 2, 2, 7, 2]);
  });

  it('довга одна назва — обрізається лише вона, справа', () => {
    const out = pairInputIds(ids(200), ids(10, 900), 128);
    expect(out).toHaveLength(128);
    expect(out.slice(1, 3)).toEqual([100, 101]);
    // A лишає 124 − 10 = 114 токенів, B цілий
    expect(out[114]).toBe(213);
    expect(out.slice(115, 117)).toEqual([2, 2]);
    expect(out.slice(117, 127)).toEqual(ids(10, 900));
  });

  it('обидві довгі — по ⌊124/2⌋ = 62', () => {
    const out = pairInputIds(ids(70), ids(90, 900), 128);
    expect(out).toHaveLength(128);
    expect(out[62]).toBe(161);
    expect(out.slice(63, 65)).toEqual([2, 2]);
    expect(out[65]).toBe(900);
    expect(out[126]).toBe(961);
  });

  it('коротша частина довша за половину, але сума завелика — коротша лишається цілою', () => {
    const out = pairInputIds(ids(100), ids(40, 900), 128);
    // B 40 ≤ 62 — ціла, A — 84
    expect(out).toHaveLength(128);
    expect(out.slice(-41, -1)).toEqual(ids(40, 900));
  });

  it('рівна довжина — нічия, обидві по 62; порядок не важить', () => {
    const ab = pairInputIds(ids(80), ids(80, 900), 128);
    const ba = pairInputIds(ids(80, 900), ids(80), 128);
    expect(ab).toHaveLength(128);
    expect(ab.slice(1, 63)).toEqual(ids(62));
    expect(ba.slice(65, 127)).toEqual(ids(62));
  });
});
