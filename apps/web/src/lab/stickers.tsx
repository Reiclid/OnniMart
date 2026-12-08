'use client';

import { useRef, type CSSProperties } from 'react';
import { useFoil, type Draw, type Layer } from './foil';
import type { Locale } from '@/i18n';

/**
 * Набір наклейок вітрини (раніше Figma: Sticker 156:2761). Кожна — справжня річ з магазину:
 * голограмний кружок, зірка, золотий «спалах», хромова розетка, емалевий значок, медаль зі
 * стрічками, крафтова бирка на нитці, шматок малярної стрічки зі шпилькою.
 */
export const STICKERS = ['discount', 'top', 'hit', 'new', 'oneplus', 'cheapest', 'pricedrop', 'onlyhere'] as const;
export type StickerType = (typeof STICKERS)[number];

/** Круглі клеїмо у верхні кути фото, ярлики — у нижні */
export const ROUND: readonly StickerType[] = ['discount', 'top', 'hit', 'new', 'oneplus'];

export const STICKER_NAMES: Record<StickerType, string> = {
  discount: 'Знижка — голограмний кружок',
  top: 'Топ — голограмна зірка',
  hit: 'Хіт — золотий спалах',
  new: 'Нове — хромова розетка',
  oneplus: '1+1 — емалевий значок',
  cheapest: 'Найдешевше — медаль №1',
  pricedrop: 'Ціна знизилась — крафтова бирка',
  onlyhere: 'Лише тут — малярна стрічка',
};

const LABELS: Record<Locale, Record<Exclude<StickerType, 'discount' | 'oneplus'>, string>> = {
  uk: { top: 'ТОП', hit: 'ХІТ', new: 'НОВЕ', cheapest: 'НАЙДЕШЕВШЕ', pricedrop: 'ЗНИЖЕНО', onlyhere: 'ЛИШЕ ТУТ' },
  en: { top: 'TOP', hit: 'HIT', new: 'NEW', cheapest: 'BEST PRICE', pricedrop: 'PRICE DROP', onlyhere: 'ONLY HERE' },
  de: { top: 'TOP', hit: 'HIT', new: 'NEU', cheapest: 'BESTPREIS', pricedrop: 'GESENKT', onlyhere: 'NUR HIER' },
};

export function stickerLabel(type: StickerType, locale: Locale, discount = 25): string {
  if (type === 'discount') return `−${discount}%`;
  if (type === 'oneplus') return '1+1';
  return LABELS[locale][type];
}

/** Розмір у CSS px */
export const SIZE: Record<StickerType, [number, number]> = {
  discount: [56, 56],
  top: [62, 60],
  hit: [60, 60],
  new: [58, 58],
  oneplus: [52, 52],
  cheapest: [84, 76],
  pricedrop: [74, 44],
  onlyhere: [90, 24],
};

const NAVY = [0.05, 0.09, 0.21] as const;
const RED = [0.78, 0.09, 0.11] as const;
const CREAM = [1, 0.97, 0.88] as const;

// ---------- геометрія ----------
type C = CanvasRenderingContext2D;
export function poly(c: C, cx: number, cy: number, n: number, ro: number, ri: number, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, r = i % 2 ? ri : ro;
    c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  c.closePath();
}
/** Розетка з напівкруглими зубцями (медалі, значки) */
function rosette(c: C, cx: number, cy: number, n: number, r: number, bump: number) {
  c.beginPath();
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * Math.PI * 2, rr = r + bump * Math.abs(Math.cos((a * n) / 2));
    c.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  c.closePath();
}
export function circle(c: C, cx: number, cy: number, r: number) {
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
}
/** Текст, що вміщується в ширину: зменшуємо шрифт, а не обрізаємо */
export function text(c: C, s: string, x: number, y: number, weight: number, px: number, maxW: number, font: (w: number, p: number) => string, spacing = 0) {
  c.font = font(weight, px);
  c.letterSpacing = `${spacing}px`;
  const tw = c.measureText(s).width;
  if (tw > maxW) {
    c.font = font(weight, (px * maxW) / tw);
  }
  c.fillText(s, x, y);
}
/** Рваний край: ламана з детермінованими зубцями */
function torn(c: C, x: number, y0: number, y1: number, dir: 1 | -1, seed: number) {
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n, j = Math.sin(seed * 13.1 + i * 7.7) * 0.5 + 0.5;
    c.lineTo(x + dir * (1 + j * 2.6), y0 + (y1 - y0) * t);
  }
}

// ---------- наклейки: шари ----------
function layers(type: StickerType, label: string): Layer[] {
  const [W, H] = SIZE[type];
  const cx = W / 2, cy = H / 2;
  const ink = (draw: Draw, rest: Partial<Layer> = {}): Layer => ({ draw, ink: NAVY, ...rest });
  switch (type) {
    case 'discount':
      return [
        ink(({ R, G, B, font }) => {
          circle(R, cx, cy, cx - 0.5); R.fill();
          circle(G, cx, cy, cx - 3.5); G.fill();
          text(B, label, cx, cy + 1, 850, 16, W - 14, font, -0.3);
        }, { metal: 2, dome: 1.8 }),
      ];
    case 'top':
      return [
        ink(({ R, G, B, font }) => {
          poly(R, cx, H * 0.54, 5, W * 0.5, W * 0.23); R.fill();
          poly(G, cx, H * 0.54, 5, W * 0.44, W * 0.2); G.fill();
          text(B, label, cx, H * 0.58, 850, 12, W * 0.36, font);
        }, { metal: 2, dome: 1.8 }),
      ];
    case 'hit':
      return [
        ink(({ R, G, B, font }) => {
          poly(R, cx, cy, 14, cx, cx * 0.8, 0); R.fill();
          poly(G, cx, cy, 14, cx - 2.5, cx * 0.8 - 2.5, 0); G.fill();
          // тиснене кільце всередині: метал вирізаний тонкою смужкою
          G.globalCompositeOperation = 'destination-out';
          G.lineWidth = 1.2; circle(G, cx, cy, cx * 0.62); G.stroke();
          G.globalCompositeOperation = 'source-over';
          text(B, label, cx, cy + 1, 900, 15, W * 0.5, font, 0.5);
        }, { metal: 0, dome: 1.4 }),
      ];
    case 'new':
      return [
        ink(({ R, G, B, font }) => {
          rosette(R, cx, cy, 24, cx - 2.6, 2.4); R.fill();
          rosette(G, cx, cy, 24, cx - 4.4, 2.2); G.fill();
          G.globalCompositeOperation = 'destination-out';
          G.lineWidth = 1; circle(G, cx, cy, cx * 0.66); G.stroke();
          G.globalCompositeOperation = 'source-over';
          text(B, label, cx, cy + 1, 850, 12.5, W * 0.56, font, 0.3);
        }, { metal: 1, dome: 1.4 }),
      ];
    case 'oneplus':
      return [
        {
          draw: ({ R, G, B, font }) => {
            circle(R, cx, cy, cx - 0.5); R.fill();
            G.lineWidth = 2.2; circle(G, cx, cy, cx - 3); G.stroke();
            G.lineWidth = 1; circle(G, cx, cy, cx - 6.5); G.stroke();
            text(B, label, cx, cy + 1, 900, 19, W - 18, font, -0.5);
          },
          base: RED, baseKind: 1, metal: 0, ink: CREAM, dome: 5,
        },
      ];
    case 'cheapest': {
      const ry = 27, rr = 19;
      return [
        // стрічки під медаллю
        {
          draw: ({ R }) => {
            for (const s of [-1, 1] as const) {
              const x0 = cx + s * 6;
              R.beginPath();
              R.moveTo(x0 - 7, ry + 4);
              R.lineTo(x0 + 7, ry + 4);
              R.lineTo(x0 + s * 14 + 7, H - 1);
              R.lineTo(x0 + s * 14, H - 6);
              R.lineTo(x0 + s * 14 - 7, H - 1);
              R.closePath();
              R.fill();
            }
          },
          base: [0.72, 0.1, 0.13], baseKind: 0, dome: 1,
        },
        ink(({ R, G, B, font }) => {
          rosette(R, cx, ry, 18, rr + 1.5, 2.6); R.fill();
          rosette(G, cx, ry, 18, rr, 2.4); G.fill();
          G.globalCompositeOperation = 'destination-out';
          G.lineWidth = 1; circle(G, cx, ry, rr * 0.72); G.stroke();
          G.globalCompositeOperation = 'source-over';
          text(B, '№1', cx, ry + 1, 900, 15, rr * 1.3, font);
        }, { metal: 0, dome: 1.6 }),
        // банер поперек: золото з ластівчиними хвостами, напис фарбою
        ink(({ R, G, B, font }) => {
          const y = 49, h = 15;
          const band = (c: C, inset: number) => {
            c.beginPath();
            c.moveTo(inset, y + inset);
            c.lineTo(W - inset, y + inset);
            c.lineTo(W - 5 - inset * 0.3, y + h / 2);
            c.lineTo(W - inset, y + h - inset);
            c.lineTo(inset, y + h - inset);
            c.lineTo(5 + inset * 0.3, y + h / 2);
            c.closePath();
            c.fill();
          };
          band(R, 0);
          band(G, 1.2);
          text(B, label, cx, y + h / 2 + 0.5, 850, 8.5, W - 18, font, 0.3);
        }, { metal: 0, dome: 0.9 }),
      ];
    }
    case 'pricedrop': {
      const hx = 13, hy = H / 2 + 3;
      return [
        // нитка з дірочки за край бирки
        {
          draw: ({ B }) => {
            B.lineWidth = 1.1;
            B.beginPath();
            B.moveTo(hx, hy);
            B.bezierCurveTo(hx - 10, hy - 6, hx - 6, 2, -5, -4);
            B.stroke();
          },
          ink: [0.45, 0.36, 0.25],
        },
        {
          draw: ({ R, B, font }) => {
            R.beginPath();
            R.moveTo(10, 6); R.lineTo(W - 1, 6); R.lineTo(W - 1, H - 1); R.lineTo(10, H - 1); R.lineTo(1, H / 2 + 3); R.closePath();
            R.fill();
            // дірочка з кільцем-люверсом
            R.globalCompositeOperation = 'destination-out';
            circle(R, hx, hy, 2.4); R.fill();
            R.globalCompositeOperation = 'source-over';
            B.lineWidth = 0.8; circle(B, hx, hy, 3.4); B.stroke();
            text(B, label, (W + 20) / 2, H / 2 + 5, 800, 10, W - 30, font, 0.4);
          },
          base: [0.78, 0.62, 0.42], baseKind: 2, ink: [0.2, 0.13, 0.06], dome: 0.8,
        },
        // червоний штамп-стрілка в куті
        {
          draw: ({ R, B, font }) => {
            R.beginPath(); R.roundRect(W - 17, 0, 15, 15, 2); R.fill();
            text(B, '↓', W - 9.5, 8, 900, 12, 12, font);
          },
          base: RED, baseKind: 1, ink: [1, 1, 1], dome: 2,
        },
      ];
    }
    case 'onlyhere':
      return [
        {
          draw: ({ R, B, font }) => {
            R.beginPath();
            R.moveTo(4, 2);
            R.lineTo(W - 4, 1);
            torn(R, W - 4, 1, H - 1, 1, 2);
            R.lineTo(4, H - 2);
            torn(R, 4, H - 2, 2, -1, 5);
            R.closePath();
            R.fill();
            text(B, label, cx + 5, cy + 0.5, 800, 10, W - 28, font, 0.6);
          },
          base: [0.95, 0.9, 0.74], baseKind: 3, ink: NAVY, dome: 0.6,
        },
        // шпилька: червона емалева голівка
        {
          draw: ({ R }) => {
            circle(R, 11, cy, 5.2); R.fill();
          },
          base: RED, baseKind: 1, dome: 4,
        },
      ];
  }
}

/** Пласкі кольори на випадок, якщо WebGL2 немає */
const FALLBACK: Record<StickerType, string> = {
  discount: '#dfe6f7', top: '#dfe6f7', hit: '#e6c56c', new: '#d4dae6', oneplus: '#c8171c', cheapest: '#e6c56c', pricedrop: '#c79e6b', onlyhere: '#f2e6bd',
};

export function Sticker({
  type,
  locale = 'uk',
  discount,
  rotate = 0,
  style,
  className = '',
}: {
  type: StickerType;
  locale?: Locale;
  discount?: number;
  /** Кут, градуси; позиції й кути в картці — від id товару (placement.ts) */
  rotate?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const label = stickerLabel(type, locale, discount);
  const [w, h] = SIZE[type];
  useFoil(ref, layers(type, label), `${type}|${label}`);
  return (
    <span
      ref={ref}
      role="img"
      aria-label={label}
      data-rotate={rotate}
      className={`inline-grid place-items-center text-[10px] font-extrabold leading-none text-[#0d1736] [.foil-on_&]:bg-transparent! [.foil-on_&]:text-transparent ${className}`}
      style={{ width: w, height: h, transform: rotate ? `rotate(${rotate}deg)` : undefined, background: FALLBACK[type], borderRadius: ROUND.includes(type) ? '50%' : 2, ...style }}
    >
      {label}
    </span>
  );
}
