import type { ListingInput } from './catalog-index';
import { quantityKey } from './catalog-index';
import { conceptOf } from './concepts';

/**
 * Автоприйняття пар черги модерації нейромережею (MATCH-03, `both_vary2`).
 * Мережа читає «назва || слоти» кожної картки; слоти — розбір назви рушієм
 * (тип, бренд, варіація, обробка, решта, ознаки, фасування), той самий, що в
 * лабораторії (ml/nn-match/slots.py). Модель і словник — поза цим пакетом.
 */

/** Роль слова в назві за базовим словником лабораторії */
export type SlotRole =
  'type' | 'variation' | 'process' | 'other' | 'noise' | 'unit';

/**
 * lexicon.json (ml/nn-match/export_lexicon.py): «<країна>|<слово в нижньому регістрі>»
 * → [роль, лема або англійський відповідник]. Леми готові, бо в продакшені немає лематизатора.
 */
export type NeuralLexicon = Record<string, [SlotRole, string]>;

/** Python `[\d.,%]+` (\d — будь-яка десяткова цифра Unicode) */
const NUMBER = /^[\p{Nd}.,%]+$/u;
const UNIT: Record<string, string> = { MASS: 'g', VOLUME: 'ml', COUNT: 'pcs' };

/**
 * Фасування словами: "MASS:400:1" → "400 g", "VOLUME:500:6" → "6 x 500 ml",
 * "MASS:1000:1:w" → "weighted per kg"; невідоме — "".
 */
export function quantityText(key: string): string {
  if (!key || key === 'none' || key === 'COUNT') return '';
  const p = key.split(':');
  if (p.length < 3) return '';
  if (p[p.length - 1] === 'w') {
    return `weighted per ${p[0] === 'MASS' ? 'kg' : 'l'}`;
  }
  const s = `${formatG(Number(p[1]))} ${UNIT[p[0]] ?? ''}`;
  return p[2] === '1' ? s : `${p[2]} x ${s}`;
}

/** Python `f"{n:g}"`: 6 значущих цифр, без нулів у кінці, експонента від 1e6 і нижче 1e-4 */
function formatG(n: number): string {
  const [mantissa, e] = n.toExponential(5).split('e');
  const exp = Number(e);
  const trim = (s: string) =>
    s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  if (exp < -4 || exp >= 6) {
    const sign = exp < 0 ? '-' : '+';
    return `${trim(mantissa)}e${sign}${String(Math.abs(exp)).padStart(2, '0')}`;
  }
  return trim(n.toFixed(5 - exp));
}

const unique = (words: string[]) => [...new Set(words)].join(' ');

/**
 * Слоти назви, як у ml/nn-match/slots.py:
 * "type: yogurt | brand: galychyna | variation: strawberry | process:  | other:  | attrs: fat=2.5 | 400 g".
 * Шум і одиниці відкидаються, числа йдуть в other, невідоме слово — other як є.
 */
export function nameSlots(
  listing: Pick<ListingInput, 'country' | 'quantity' | 'features'> & {
    name: string;
  },
  lexicon: NeuralLexicon,
): string {
  const slot: Record<'type' | 'variation' | 'process' | 'other', string[]> = {
    type: [],
    variation: [],
    process: [],
    other: [],
  };
  for (const token of listing.features.tokens) {
    // Як у лабораторному розборі: службові символи TSV у слові стають пробілом
    const t = token.surface.replace(/[\t\r\n|]+/g, ' ').trim();
    if (!t) continue;
    if (NUMBER.test(t)) {
      slot.other.push(t);
      continue;
    }
    const lower = t.toLowerCase();
    const [role, word] = lexicon[`${listing.country}|${lower}`] ?? [
      'other',
      lower,
    ];
    if (role === 'noise' || role === 'unit') continue;
    slot[role].push(word);
  }
  const concept = conceptOf(listing.name);
  if (concept && !slot.type.includes(concept)) slot.type.unshift(concept);
  const attrs = listing.features.attributes;
  const parts = [
    `type: ${unique(slot.type)}`,
    `brand: ${listing.features.brand || '-'}`,
    `variation: ${unique(slot.variation)}`,
    `process: ${unique(slot.process)}`,
    `other: ${unique(slot.other)}`,
  ];
  const keys = Object.keys(attrs).sort();
  if (keys.length) {
    parts.push(`attrs: ${keys.map((k) => `${k}=${attrs[k]}`).join(' ')}`);
  }
  const qty = quantityText(quantityKey(listing.quantity));
  if (qty) parts.push(qty);
  return parts.join(' | ');
}

/** Текст картки для моделі: назва (без табуляцій і переносів, як у датасеті) і слоти */
export function modelText(rawName: string, slots: string): string {
  return `${rawName.replace(/[\t\r\n]+/g, ' ').trim()} || ${slots}`;
}

/** Слова слота: "brand: -" і порожній слот — порожня множина */
function slotWords(slots: string, name: string): Set<string> {
  const part = slots.split(' | ').find((p) => p.startsWith(`${name}: `));
  const words = (part?.slice(name.length + 2) ?? '').split(/\s+/);
  return new Set(words.filter((w) => w && w !== '-'));
}

const sameSet = (a: Set<string>, b: Set<string>) =>
  a.size === b.size && [...a].every((w) => b.has(w));

/** Чому правила не довіряють прийняттю мережею */
export type NeuralVeto = 'brand' | 'process' | 'variation';

/**
 * М'яке вето (ml/nn-match/veto_eval.py): бренд різний або лише з одного боку
 * («Манго Feels good» / «Манго сушений»), різна обробка (нарізаний / цілий),
 * варіація (смак, колір) лише з одного боку.
 */
export function neuralVeto(slotsA: string, slotsB: string): NeuralVeto[] {
  const veto: NeuralVeto[] = [];
  if (!sameSet(slotWords(slotsA, 'brand'), slotWords(slotsB, 'brand'))) {
    veto.push('brand');
  }
  if (!sameSet(slotWords(slotsA, 'process'), slotWords(slotsB, 'process'))) {
    veto.push('process');
  }
  if (
    slotWords(slotsA, 'variation').size > 0 !==
    slotWords(slotsB, 'variation').size > 0
  ) {
    veto.push('variation');
  }
  return veto;
}

/** Кандидат черги: усі поля — з найкращої за мережею картки фасування (≤ 5 з інших мереж) */
export interface NeuralCandidate {
  /** Найбільша ймовірність мережі «той самий товар» */
  p: number;
  /** Правила бачать конфлікт (CatalogIndex.conflict) */
  conflict: boolean;
  sameCountry: boolean;
  veto: NeuralVeto[];
  /** В обох є GTIN і жоден не збігся — лишається модератору */
  barcodeMismatch?: boolean;
  /** Фасування картки й кандидата різні (пропозиція застаріла, напр. після PR #10 про вагу лотка) */
  quantityMismatch?: boolean;
}

export type NeuralReject =
  | 'empty'
  | 'barcodeMismatch'
  | 'quantity'
  | 'low'
  | 'conflict'
  | 'country'
  | 'veto'
  | 'several';

export const NEURAL_ACCEPT = 0.95;

const rejectOf = (c: NeuralCandidate, accept: number): NeuralReject | null =>
  c.barcodeMismatch
    ? 'barcodeMismatch'
    : c.quantityMismatch
      ? 'quantity'
      : c.p < accept
        ? 'low'
        : c.conflict
          ? 'conflict'
          : !c.sameCountry
            ? 'country'
            : c.veto.length
              ? 'veto'
              : null;

/**
 * Автоприйняття: P ≥ accept, без конфлікту правил, та сама країна, без вето.
 * Приймаємо лише єдиного такого кандидата; інакше — причина для логу (решта йде людині):
 * кілька кандидатів — 'several', жоден — причина кандидата з найбільшою P.
 */
export function neuralAccept<T extends NeuralCandidate>(
  candidates: T[],
  opts: { accept?: number } = {},
): { candidate: T } | { candidate: null; reason: NeuralReject } {
  const accept = opts.accept ?? NEURAL_ACCEPT;
  const passed = candidates.filter((c) => rejectOf(c, accept) === null);
  if (passed.length === 1) return { candidate: passed[0] };
  if (passed.length > 1) return { candidate: null, reason: 'several' };
  if (!candidates.length) return { candidate: null, reason: 'empty' };
  const best = candidates.reduce((a, b) => (b.p > a.p ? b : a));
  return { candidate: null, reason: rejectOf(best, accept)! };
}

/** Службові токени XLM-R: <s> = 0, </s> = 2 (заповнювач <pad> = 1 ставить скорер) */
const BOS = 0;
const EOS = 2;

/**
 * input_ids пари `<s> A </s></s> B </s>` з обрізанням longest_first, як у Python (tokenizers):
 * коротша назва лишає ≤ ⌊(maxLen − 4) / 2⌋ токенів, довша — решту; обрізання справа.
 * Вбудоване обрізання пари в transformers.js інше (MATCH-03 P0: ~11 % довгих пар).
 */
export function pairInputIds(
  idsA: number[],
  idsB: number[],
  maxLen: number,
): number[] {
  const max = maxLen - 4;
  let [na, nb] = [idsA.length, idsB.length];
  if (na + nb > max) {
    const short = Math.min(na, nb, Math.floor(max / 2));
    [na, nb] = na > nb ? [max - short, short] : [short, max - short];
  }
  return [BOS, ...idsA.slice(0, na), EOS, EOS, ...idsB.slice(0, nb), EOS];
}
