'use client';

import { useRef } from 'react';
import { useFoil, type Edition, type Layer } from './foil';
import { hexRgb } from './palette';
import { circle, poly, text } from './stickers';

/**
 * Напрями наклейок: ті самі три прості стікери в чотирьох матеріалах, щоб обрати стиль
 * до того, як перемальовувати весь набір. Джерела ідей: вініловий die-cut з білим краєм і лаком,
 * голо-вініл з блискітками (pokemon-cards-css), різографія з растром і зсувом фарби (Codrops).
 */
export const DIRECTIONS = ['vinyl', 'glitter', 'riso', 'flat'] as const;
/** «sparkle» — блискітки з білою обвідкою під написом: обраний напрям (08.12), читається на будь-якому відблиску */
export type Style = Direction | 'sparkle';
export type Direction = (typeof DIRECTIONS)[number];

export const DIRECTION_NAMES: Record<Direction, [string, string]> = {
  vinyl: ['A · Вініл під лаком', 'Простий друк, товстий білий край висічки, глянцевий відблиск іде за світлом; у прямокутника загнутий куточок.'],
  glitter: ['B · Голо-вініл з блискітками', 'Те саме, але замість кольору — дрібні лусочки, кожна блищить у свій бік і переливається веселкою.'],
  riso: ['C · Різографія на папері', 'Дві фарби, растрові точки, зерно й легкий зсув фарби; матовий кремовий папір.'],
  flat: ['D · Плаский друк', 'Без ефектів, лише папір і білий край — для порівняння.'],
};

export type Kind = 'discount' | 'new' | 'oneplus';
export const KINDS: Kind[] = ['discount', 'new', 'oneplus'];
const LABEL: Record<Kind, string> = { discount: '−25%', new: 'НОВЕ', oneplus: '1+1' };
const SIZE: Record<Kind, [number, number]> = { discount: [62, 62], new: [68, 68], oneplus: [80, 52] };
/** Колір друку й колір напису для кожного стікера; для різографа — його фарби */
const PRINT: Record<Kind, { color: [number, number, number]; ink: [number, number, number]; riso: [number, number, number]; risoInk: [number, number, number] }> = {
  discount: { color: [0.88, 0.15, 0.17], ink: [1, 1, 1], riso: [1, 0.42, 0.2], risoInk: [0, 0.47, 0.75] },
  new: { color: [1, 0.82, 0.25], ink: [0.05, 0.09, 0.21], riso: [1, 0.91, 0], risoInk: [1, 0.28, 0.69] },
  oneplus: { color: [0.1, 0.62, 1], ink: [1, 1, 1], riso: [1, 0.28, 0.69], risoInk: [0, 0.47, 0.75] },
};
const FOLD = 13;

function shape(kind: Kind, c: CanvasRenderingContext2D, inset: number) {
  const [w, h] = SIZE[kind];
  if (kind === 'discount') circle(c, w / 2, h / 2, w / 2 - inset);
  else if (kind === 'new') poly(c, w / 2, h / 2, 10, w / 2 - inset, (w / 2 - inset) * 0.8);
  else {
    // прямокутник із загнутим правим верхнім кутом: кут зрізано по діагоналі
    c.beginPath();
    c.moveTo(inset + 6, inset);
    c.lineTo(w - FOLD - inset * 0.4, inset);
    c.lineTo(w - inset, FOLD + inset * 0.4);
    c.lineTo(w - inset, h - inset - 6);
    c.quadraticCurveTo(w - inset, h - inset, w - inset - 6, h - inset);
    c.lineTo(inset + 6, h - inset);
    c.quadraticCurveTo(inset, h - inset, inset, h - inset - 6);
    c.lineTo(inset, inset + 6);
    c.quadraticCurveTo(inset, inset, inset + 6, inset);
    c.closePath();
  }
}

/** Напис з білою обвідкою: обвідка — основа шару (R), літери — фарба (B) */
function keyText(R: CanvasRenderingContext2D, B: CanvasRenderingContext2D, kind: Kind, font: (wt: number, px: number) => string) {
  const [w, h] = SIZE[kind];
  const x = kind === 'oneplus' ? w / 2 - 3 : w / 2, y = h / 2 + 1, px = kind === 'oneplus' ? 22 : 15, maxW = w - 24;
  for (const c of [R, B]) {
    c.font = font(900, px);
    c.letterSpacing = '-0.3px';
    const tw = c.measureText(LABEL[kind]).width;
    if (tw > maxW) c.font = font(900, (px * maxW) / tw);
  }
  R.lineWidth = 5;
  R.strokeText(LABEL[kind], x, y);
  B.fillText(LABEL[kind], x, y);
}

/** Блискітки з відтінком плашки, напис темною фарбою на білій обвідці */
function sparkle(kind: Kind, plate: string, ink: string): Layer[] {
  const [w] = SIZE[kind];
  const out: Layer[] = [
    { draw: ({ R }) => (shape(kind, R, 0), R.fill()), base: [1, 1, 1], baseKind: 4, dome: 1.6 },
    { draw: ({ G }) => (shape(kind, G, 4), G.fill()), metal: 4, base: hexRgb(plate), dome: 1.2 },
    { draw: ({ R, B, font }) => keyText(R, B, kind, font), base: [1, 1, 1], baseKind: 4, ink: hexRgb(ink), dome: 0.8 },
  ];
  if (kind === 'oneplus') out.push(fold(w, [0.9, 0.91, 0.93]));
  return out;
}

function fold(w: number, base: [number, number, number]): Layer {
  return {
    draw: ({ R }) => {
      R.beginPath();
      R.moveTo(w - FOLD, 0);
      R.lineTo(w - FOLD, FOLD);
      R.lineTo(w, FOLD);
      R.closePath();
      R.fill();
    },
    base,
    baseKind: 0,
    dome: 0.6,
  };
}

function layers(kind: Kind, dir: Direction): Layer[] {
  const [w, h] = SIZE[kind];
  const p = PRINT[kind];
  const label = (c: CanvasRenderingContext2D, font: (wt: number, px: number) => string) =>
    text(c, LABEL[kind], kind === 'oneplus' ? w / 2 - 3 : w / 2, h / 2 + 1, 900, kind === 'oneplus' ? 22 : 15, w - 22, font, -0.3);
  const edge = dir === 'riso' ? 2.5 : 4;
  const out: Layer[] = [
    // білий (у різографа — кремовий) край висічки
    {
      draw: ({ R }) => {
        shape(kind, R, 0);
        R.fill();
      },
      base: dir === 'riso' ? [0.95, 0.92, 0.85] : [1, 1, 1],
      baseKind: dir === 'flat' || dir === 'riso' ? 0 : 4,
      dome: 1.6,
    },
    dir === 'glitter'
      ? {
          draw: ({ G, B, font }) => {
            shape(kind, G, edge);
            G.fill();
            label(B, font);
          },
          metal: 4,
          ink: [0.05, 0.09, 0.21],
          dome: 1.2,
        }
      : {
          draw: ({ R, B, font }) => {
            shape(kind, R, edge);
            R.fill();
            label(B, font);
          },
          base: dir === 'riso' ? p.riso : p.color,
          ink: dir === 'riso' ? p.risoInk : p.ink,
          baseKind: dir === 'vinyl' ? 4 : dir === 'riso' ? 5 : 0,
          dome: 1.2,
        },
  ];
  // загнутий куточок: видно білу підкладку з тильного боку
  if (kind === 'oneplus') out.push(fold(w, dir === 'riso' ? [0.9, 0.87, 0.8] : [0.9, 0.91, 0.93]));
  return out;
}

export function DirectionSticker({
  kind,
  dir,
  rotate = 0,
  wear = 0,
  plate = '#ffe800',
  ink = '#c8102e',
  fx = 'none',
}: {
  kind: Kind;
  dir: Style;
  rotate?: number;
  /** 0 — нова, 1 — потерта (шейдер подряпин) */
  wear?: number;
  /** Для «sparkle»: відтінок блискіток і колір напису */
  plate?: string;
  ink?: string;
  /** Ефект-«видання» поверх матеріалу (окрема програма шейдера) */
  fx?: Edition;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [w, h] = SIZE[kind];
  useFoil(ref, dir === 'sparkle' ? sparkle(kind, plate, ink) : layers(kind, dir), `${kind}|${dir}|${plate}|${ink}`);
  return (
    <span
      ref={ref}
      role="img"
      aria-label={LABEL[kind]}
      data-rotate={rotate}
      data-wear={wear}
      data-fx={fx}
      className="inline-grid place-items-center text-[11px] font-black text-white [.foil-on_&]:bg-transparent! [.foil-on_&]:text-transparent"
      style={{ width: w, height: h, transform: rotate ? `rotate(${rotate}deg)` : undefined, background: `rgb(${PRINT[kind].color.map((v) => v * 255).join(' ')})`, borderRadius: kind === 'oneplus' ? 6 : '50%' }}
    >
      {LABEL[kind]}
    </span>
  );
}
