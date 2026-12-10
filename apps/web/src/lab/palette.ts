import { contrast, hexToOklch, oklchToHex } from '@/design/color';

/**
 * Гармонії кольорового кола в OKLCH: відтінки рівно рознесені по колу, а світлість і насиченість
 * однакові на око (у HSL жовтий і синій тієї самої «світлості» виглядають зовсім по-різному).
 */
export const SCHEMES = {
  liked: { name: 'Теплі сусіди (як «НОВЕ» в різографії)', offsets: [0, -75] },
  complementary: { name: 'Доповнювальні — навпроти', offsets: [0, 180] },
  split: { name: 'Розщеплена доповнювальна', offsets: [0, 150, 210] },
  triad: { name: 'Тріада — трикутник', offsets: [0, 120, 240] },
  square: { name: 'Квадрат', offsets: [0, 90, 180, 270] },
} as const;
export type Scheme = keyof typeof SCHEMES;

/** Відтінок жовтої фарби різографа (#ffe800) — від нього власнику сподобалось «НОВЕ» */
export const LIKED_HUE = Math.round(hexToOklch('#ffe800').h);

/** Найбільша насиченість, що ще влазить у sRGB, — без зсуву відтінку від обрізання каналів */
export function vivid(l: number, h: number, cap = 0.3): string {
  let lo = 0, hi = cap;
  for (let i = 0; i < 18; i++) {
    const c = (lo + hi) / 2;
    const back = hexToOklch(oklchToHex({ l, c, h }));
    if (Math.abs(back.c - c) < 0.004 && (c < 0.02 || Math.abs(((back.h - h + 540) % 360) - 180) < 2)) lo = c;
    else hi = c;
  }
  return oklchToHex({ l, c: lo, h });
}

const norm = (h: number) => ((h % 360) + 360) % 360;

/**
 * Кольори схеми: плашка — світла й соковита (найкраще світлість під відтінок: жовтий світлий, синій
 * темніший), напис — темний відтінок іншого кольору схеми; контраст ≥ 4,5 (WCAG AA), інакше темніше.
 */
export function harmony(scheme: Scheme, hue: number) {
  const hues = SCHEMES[scheme].offsets.map((o) => norm(hue + o));
  // світлість плашки: жовто-зелені витримують дуже світлі, сині й фіолетові — ні
  const plateL = (h: number) => 0.68 + 0.19 * Math.max(0, Math.cos(((h - 105) * Math.PI) / 180));
  return hues.map((h, i) => {
    const plate = vivid(plateL(h), h);
    const other = hues[(i + 1) % hues.length];
    let l = 0.5;
    let ink = vivid(l, other);
    while (contrast(plate, ink) < 4.5 && l > 0.2) {
      l -= 0.04;
      ink = vivid(l, other);
    }
    // темна плашка (синя, фіолетова) — тоді чорнильно-синій; світлий напис не годиться: під ним біла обвідка
    if (contrast(plate, ink) < 4.5) ink = '#0a0f1f';
    return { hue: h, plate, ink };
  });
}

export const hexRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
