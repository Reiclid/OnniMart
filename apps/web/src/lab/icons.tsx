import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { customVars, useAccent } from './wheel';

/**
 * Іконки застосунку: сітка 24 px, лінія 1,75 з прямими кінцями й кутами (як прямокутні кнопки, без
 * округлостей), колір — від тексту (`currentColor`). Малюнки наші, не з бібліотек.
 */
/** Набір 1 — лишається як попередня версія на полотні */
const ICONS_V1 = {
  search: { label: 'Пошук', use: 'Поле пошуку, шапка', d: <path d="M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15 15l5 5" /> },
  scan: { label: 'Сканер штрихкоду', use: 'Біля пошуку', d: <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 8v8M10 8v8M12.5 8v8M15 8v8M17 8v8" /> },
  bell: { label: 'Сповіщення', use: 'Шапка, таб-бар, «Стежити»', d: <path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15L6 17ZM10 21.5h4" /> },
  heart: { label: 'В обране', use: 'Картка, сторінка товару', d: <path d="M12 20 4.5 12.5a4.2 4.2 0 0 1 6-6L12 8l1.5-1.5a4.2 4.2 0 0 1 6 6L12 20Z" /> },
  heartOn: { label: 'В обраному', use: 'Те саме, вибрано', d: <path d="M12 20 4.5 12.5a4.2 4.2 0 0 1 6-6L12 8l1.5-1.5a4.2 4.2 0 0 1 6 6L12 20Z" fill="currentColor" /> },
  home: { label: 'Головна', use: 'Таб-бар', d: <path d="M3.5 11 12 4l8.5 7M6 9v11h12V9M10 20v-5h4v5" /> },
  catalog: { label: 'Каталог', use: 'Таб-бар', d: <path d="M4 4h7v7H4V4ZM13 4h7v7h-7V4ZM4 13h7v7H4v-7ZM13 13h7v7h-7v-7Z" /> },
  user: { label: 'Профіль', use: 'Таб-бар, вхід', d: <path d="M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0" /> },
  back: { label: 'Назад', use: 'Шапка сторінки', d: <path d="M15 5l-7 7 7 7" /> },
  next: { label: 'Далі', use: 'Рядки списків, «Усі»', d: <path d="M9 5l7 7-7 7" /> },
  down: { label: 'Розгорнути', use: 'Вибір країни, меню', d: <path d="M5 9l7 7 7-7" /> },
  close: { label: 'Закрити', use: 'Діалоги, очистити пошук', d: <path d="M6 6l12 12M18 6 6 18" /> },
  menu: { label: 'Меню', use: 'Адмінка, вузький десктоп', d: <path d="M4 7h16M4 12h16M4 17h16" /> },
  filter: { label: 'Фільтри', use: 'Каталог, пошук', d: <path d="M4 6h16M7 12h10M10 18h4" /> },
  sort: { label: 'Сортування', use: 'Каталог, пошук', d: <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" /> },
  share: { label: 'Поділитися', use: 'Сторінка товару', d: <path d="M12 3v12M7 8l5-5 5 5M5 13v8h14v-8" /> },
  tag: { label: 'Знижка', use: 'Бейдж знижки, «Гарячі знижки»', d: <path d="M3 3h8.5l9.5 9.5-8.5 8.5L3 11.5V3ZM8 7v2" /> },
  store: { label: 'Мережа', use: 'Ціни в мережах, «у Ашан»', d: <path d="M3 9l2-5h14l2 5H3ZM5 9v11h14V9M10 20v-6h4v6" /> },
  pin: { label: 'Магазини поруч', use: 'Мапа магазинів (заплановано)', d: <path d="M12 21s-7-6.5-7-11.5a7 7 0 0 1 14 0C19 14.5 12 21 12 21ZM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" /> },
  chart: { label: 'Історія ціни', use: 'Сторінка товару', d: <path d="M3 3v18h18M7 15l4-4 3 3 6-6" /> },
  drop: { label: 'Ціна впала', use: 'Сповіщення, рядки мереж', d: <path d="M4 7l6 6 4-4 6 6M20 10v5h-5" /> },
  rise: { label: 'Ціна зросла', use: 'Сповіщення, рядки мереж', d: <path d="M4 17l6-6 4 4 6-6M20 14V9h-5" /> },
  globe: { label: 'Країна й валюта', use: 'Шапка (UA · ₴)', d: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /> },
  clock: { label: 'Оновлено', use: 'Рядок довіри, мережі', d: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.5 3.5" /> },
  check: { label: 'Готово', use: 'Вибір, «Ви стежите»', d: <path d="M5 12.5 9.5 17 19 7" /> },
  plus: { label: 'Додати', use: 'Кількість, порівняння', d: <path d="M12 5v14M5 12h14" /> },
  minus: { label: 'Прибрати', use: 'Кількість', d: <path d="M5 12h14" /> },
  info: { label: 'Пояснення', use: '«Як ми рахуємо ціни»', d: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7v1.5" /> },
  alert: { label: 'Увага', use: 'Помилки, застарілі ціни', d: <path d="M12 3.5 21.5 20h-19L12 3.5ZM12 10v5M12 16.5V18" /> },
  trash: { label: 'Видалити', use: 'Обране, сповіщення', d: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /> },
  sliders: { label: 'Налаштування', use: 'Профіль', d: <path d="M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4" /> },
  logout: { label: 'Вийти', use: 'Профіль', d: <path d="M10 4H4v16h6M14 8l4 4-4 4M18 12H9" /> },
  external: { label: 'На сайт мережі', use: 'Рядок мережі', d: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" /> },
} satisfies Record<string, { label: string; use: string; d: ReactNode }>;


/**
 * Частина іконки. Частини не торкаються одна одної: між ними щонайменше ~1 px зазору навіть з
 * квадратними кінцями лінії, тож на 16 px іконка не злипається в пляму.
 * tap — після короткого натискання, hold — поки затиснуто, idle — у спокої (лише в деяких).
 * Значення — CSS animation без префікса: 'swing .7s' → 'om-swing .7s'.
 */
/** Акцентне вкраплення: колір із кола (--tint-*); де змінних нема — звичайний колір лінії */
type Tint = 'acc' | 'warm' | 'cool' | 'sun';
type Part = {
  d: string;
  o?: string;
  tap?: string;
  hold?: string;
  release?: string;
  idle?: string;
  hide?: boolean;
  draw?: boolean;
  fill?: boolean;
  dx?: number;
  dy?: number;
  /** лінія (і заливка, якщо fill) кольором вкраплення */
  tint?: Tint;
  /** пляма-заливка без лінії під рештою частин; без змінних — невидима */
  spot?: Tint;
};
type Def = {
  label: string;
  use: string;
  o?: string;
  g?: { tap?: string; hold?: string; release?: string; idle?: string };
  parts: Part[];
  /** свій рух від початку до кінця — без загального підстрибу після відпускання */
  noPop?: boolean;
  /** уся іконка кольором вкраплення (без змінних — звичайний колір лінії) */
  tint?: Tint;
  /** лінії перетікають у іншу фігуру (плюс → галочка): форма на поступі 0…1, рахується покадрово */
  morph?: (t: number) => Line[];
};

/** Лінія як центр, кут і довжина: так при перетіканні вона повертається, а не ковзає кінцями навскіс */
export type Line = { x: number; y: number; a: number; l: number };
const lineD = ({ x, y, a, l }: Line) => {
  const r = (a * Math.PI) / 180;
  const dx = (Math.cos(r) * l) / 2;
  const dy = (Math.sin(r) * l) / 2;
  return `M${(x - dx).toFixed(3)} ${(y - dy).toFixed(3)}L${(x + dx).toFixed(3)} ${(y + dy).toFixed(3)}`;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixLine = (p: Line, q: Line, t: number): Line => ({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), a: lerp(p.a, q.a, t), l: lerp(p.l, q.l, t) });
const unit = (a: number) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)] as const;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Вертикаль плюса → довге плече галочки (9,5 17 → 19 7); коротке плече — 5 12,5 → 9,5 17 */
const PLUS_V: Line = { x: 12, y: 12, a: 90, l: 14 };
const CHECK_LONG: Line = { x: 14.25, y: 12, a: 90 + 43.53, l: Math.hypot(9.5, 10) };
const CHECK_SHORT: Line = { x: 7.25, y: 14.75, a: 45, l: Math.hypot(4.5, 4.5) };

/** Поступ у вікні [a, b]; згасання лише на внутрішніх стиках (початок і кінець усього руху вже плавні) */
const window01 = (t: number, a: number, b: number, ease: 'out' | 'both' | 'in') => {
  const x = clamp01((t - a) / (b - a));
  if (ease === 'out') return 1 - (1 - x) * (1 - x);
  if (ease === 'in') return x * x;
  return x * x * (3 - 2 * x);
};

/**
 * Плюс → галочка (як на ескізі власника), одним рухом без зупинок між діями:
 * горизонталь втягується справа, лишаючи хвостик ліворуч; ще до кінця — уся фігура повертається за
 * годинниковою стрілкою (~44°); під час повороту хвостик сповзає вздовж довгої лінії до її нижнього кінця.
 * Дії накладаються в часі, тож етапів не видно. Хвостик лежить на прямій через точку кріплення на довгій лінії.
 */
export function plusCheck(t: number): Line[] {
  // Загальний поступ — синусний розгін і гальмування; дії — перекриті вікна
  const g = (1 - Math.cos(Math.PI * clamp01(t))) / 2;
  const p1 = window01(g, 0, 0.55, 'out');
  const p2 = window01(g, 0.15, 0.85, 'both');
  const p3 = window01(g, 0.4, 1, 'in');
  const short = CHECK_SHORT.l;
  const v = mixLine(PLUS_V, CHECK_LONG, p2);
  const [dx, dy] = unit(v.a);
  const slide = (v.l / 2) * p3;
  const jx = v.x + dx * slide;
  const jy = v.y + dy * slide;
  const a = v.a + lerp(-90, CHECK_SHORT.a - CHECK_LONG.a, p2);
  const [ex, ey] = unit(a);
  // Правий (внутрішній) кінець: від 19 (7 за точкою кріплення) до самої точки кріплення
  const reach = (PLUS_V.l / 2) * (1 - p1);
  const l = lerp(PLUS_V.l, short, p1);
  const ix = jx + ex * reach;
  const iy = jy + ey * reach;
  return [v, { x: ix - (ex * l) / 2, y: iy - (ey * l) / 2, a, l }];
}

const ring = (cx: number, cy: number, r: number) => `M${cx} ${cy - r}a${r} ${r} 0 1 0 0 ${2 * r} ${r} ${r} 0 0 0 0 ${-2 * r}Z`;
const HEART = 'M12 20 4.5 12.5a4.2 4.2 0 0 1 6-6L12 8l1.5-1.5a4.2 4.2 0 0 1 6 6L12 20Z';
/** Полотнище прапора: хвиля сильніша до вільного краю; amp 0 — рівне */
const FLAG_X = [8, 10.875, 13.75, 16.625, 19.5];
const flagD = (phase: number, amp: number) => {
  const y = (x: number, base: number) => {
    const t = (x - 8) / 11.5;
    return +(base + amp * t * Math.sin(phase - t * Math.PI * 1.5)).toFixed(2);
  };
  const top = FLAG_X.map((x) => `${x} ${y(x, 4)}`);
  const bottom = [...FLAG_X].reverse().map((x) => `${x} ${y(x, 13)}`);
  return `M${top.join('L')}L${bottom.join('L')}Z`;
};
const flagFrames = (name: string, frames: [string, number, number][]) =>
  `@keyframes om-${name}{${frames.map(([at, ph, amp]) => `${at}{d:path("${flagD(ph, amp)}")}`).join('')}}`;
const Q = Math.PI / 2;

/** Плюс і галочка з однаковою будовою (дві лінії), щоб одне перетікало в інше */


const TILES: [number, number, number, number][] = [
  [4, 4, -1, -1],
  [14, 4, 1, -1],
  [4, 14, -1, 1],
  [14, 14, 1, 1],
];

/** Набір 2: частини розділені, кожна іконка відгукується на натискання й затискання */
const ICONS = {
  search: { label: 'Пошук', use: 'Поле пошуку, шапка', o: '10.5px 10.5px', g: { tap: 'tilt .45s', hold: 'orbit .9s linear infinite' }, parts: [{ d: ring(10.5, 10.5, 6) }, { d: 'M17 17l3.5 3.5' }] },
  scan: {
    label: 'Сканер штрихкоду',
    use: 'Біля пошуку',
    g: { tap: 'pulse .4s' },
    parts: [
      { d: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5' },
      { d: 'M7.5 8v8M10.5 8v8M13.5 8v8M16.5 8v8' },
      { d: 'M5 12h14', tint: 'warm', hide: true, tap: 'scan .6s ease-in-out', hold: 'scan 1s ease-in-out infinite', idle: 'scan-idle 4s ease-in-out 1s infinite' },
    ],
  },
  bell: {
    label: 'Сповіщення',
    use: 'Шапка, таб-бар, «Стежити»',
    o: '12px 3.5px',
    parts: [
      { d: 'M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15L6 17Z', spot: 'sun', tap: 'swing .7s', hold: 'swing .7s infinite', idle: 'ring 6s 1s infinite' },
      { d: 'M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15L6 17Z', tap: 'swing .7s', hold: 'swing .7s infinite', idle: 'ring 6s 1s infinite' },
      { d: 'M10.5 21.75h3', tap: 'swing .7s .07s', hold: 'swing .7s .07s infinite', idle: 'ring 6s 1.07s infinite' },
    ],
  },
  heart: { label: 'В обране', use: 'Картка, сторінка товару', o: '12px 13px', parts: [{ d: HEART, tint: 'warm', tap: 'beat .6s', hold: 'beat .9s infinite' }] },
  heartOn: { label: 'В обраному', use: 'Те саме, вибрано', o: '12px 13px', parts: [{ d: HEART, fill: true, tint: 'warm', tap: 'beat .6s', hold: 'beat .9s infinite' }] },
  home: {
    label: 'Головна',
    use: 'Таб-бар',
    parts: [
      { d: 'M3 11.5 12 4l9 7.5', o: '12px 4px', tap: 'hop .45s', hold: 'hop .8s infinite' },
      { d: 'M6 13.5v7h4M14 20.5h4v-7', o: '12px 20.5px', tap: 'pulse .45s' },
    ],
  },
  catalog: { label: 'Каталог', use: 'Таб-бар', parts: TILES.map(([x, y, dx, dy]) => ({ d: `M${x} ${y}h6v6h-6Z`, dx: dx * 1.5, dy: dy * 1.5, tap: 'out .45s', hold: 'out .9s ease-in-out infinite' })) },
  user: {
    label: 'Профіль',
    use: 'Таб-бар, вхід',
    parts: [{ d: ring(12, 7.5, 3.5), tap: 'nod .45s', hold: 'nod .8s infinite' }, { d: 'M5 21a7 7 0 0 1 14 0' }],
  },
  back: { label: 'Назад', use: 'Шапка сторінки', parts: [{ d: 'M15 5l-7 7 7 7', tap: 'left .4s', hold: 'left .7s infinite' }] },
  next: { label: 'Далі', use: 'Рядки списків, «Усі»', parts: [{ d: 'M9 5l7 7-7 7', tap: 'right .4s', hold: 'right .7s infinite' }] },
  down: { label: 'Розгорнути', use: 'Вибір країни, меню', parts: [{ d: 'M5 9l7 7 7-7', tap: 'down .4s', hold: 'down .7s infinite' }] },
  close: {
    label: 'Закрити',
    use: 'Діалоги, очистити пошук',
    tint: 'warm',
    // Хрестик закручується на чверть оберту, як кришка: стискається, проскакує далі й осідає. Кінцевий
    // хрестик такий самий, як початковий, тож повернення непомітне; затиснутий — крутиться далі поштовхами
    o: '12px 12px',
    noPop: true,
    g: { tap: 'twist .55s ease-in-out', hold: 'twist .9s ease-in-out infinite' },
    parts: [{ d: 'M6 6l12 12' }, { d: 'M18 6 6 18' }],
  },
  menu: {
    label: 'Меню',
    use: 'Адмінка, вузький десктоп',
    parts: [7, 12, 17].map((y, i) => ({ d: `M4 ${y}h16`, o: `4px ${y}px`, tap: `scalex .4s ${i * 0.06}s`, hold: `scalex .9s ${i * 0.12}s infinite` })),
  },
  filter: {
    label: 'Фільтри',
    use: 'Каталог, пошук',
    parts: ['M4 6h16', 'M7 12h10', 'M10 18h4'].map((d, i) => ({ d, o: `12px ${6 + i * 6}px`, tap: `scalex .4s ${i * 0.06}s`, hold: `scalex .9s ${i * 0.12}s infinite` })),
  },
  sort: {
    label: 'Сортування',
    use: 'Каталог, пошук',
    parts: [
      { d: 'M8 4v16M4 8l4-4 4 4', tap: 'up .4s', hold: 'up .8s infinite' },
      { d: 'M16 20V4M12 16l4 4 4-4', tap: 'down .4s', hold: 'down .8s infinite' },
    ],
  },
  share: { label: 'Поділитися', use: 'Сторінка товару', parts: [{ d: 'M12 3.5V14M7.5 8 12 3.5 16.5 8', tap: 'up .45s', hold: 'up .8s infinite' }, { d: 'M5 12.5V21h14v-8.5' }] },
  tag: {
    label: 'Знижка',
    use: 'Бейдж знижки, «Гарячі знижки»',
    o: '7.5px 7.5px',
    g: { tap: 'wiggle .6s', hold: 'wiggle .8s infinite', idle: 'wiggle-idle 5s 1.5s infinite' },
    parts: [{ d: 'M3 3h8.5l9.5 9.5-8.5 8.5L3 11.5V3Z' }, { d: ring(7.5, 7.5, 1.5), tint: 'warm', fill: true }],
  },
  store: {
    label: 'Мережа',
    use: 'Ціни в мережах, «у Ашан»',
    parts: [{ d: 'M3 9.5 5 4h14l2 5.5H3Z', o: '12px 4px', tap: 'hop .45s', hold: 'hop .8s infinite' }, { d: 'M5 12v8.5h4.5M14.5 20.5H19V12' }],
  },
  pin: {
    label: 'Магазини поруч',
    use: 'Мапа магазинів (заплановано)',
    o: '12px 20.5px',
    parts: [
      { d: 'M12 20.5s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z', tap: 'land .6s', hold: 'hop-land .8s infinite' },
      { d: ring(12, 9.5, 2), tint: 'cool', fill: true, tap: 'land .6s', hold: 'hop-land .8s infinite' },
      { d: 'M9.5 22.75h5', o: '12px 22.75px', hide: true, tap: 'ripple .6s', hold: 'ripple-loop .8s infinite' },
    ],
  },
  chart: { label: 'Історія ціни', use: 'Сторінка товару', parts: [{ d: 'M3 3v18h18' }, { d: 'M7.5 14.5l3.5-3.5 3 3 5.5-5.5', tint: 'warm', draw: true, tap: 'draw .6s ease-out', hold: 'draw 1.2s ease-in-out infinite' }] },
  drop: {
    label: 'Ціна впала',
    use: 'Сповіщення, рядки мереж',
    parts: [
      { d: 'M4 7l6 6 4-4 6 6', draw: true, tap: 'trace .6s ease-out', hold: 'trace 1.1s ease-in-out infinite', idle: 'trace-idle 5s ease-in-out 1s infinite' },
      { d: 'M20 10v5h-5', o: '20px 15px', tap: 'head .6s', hold: 'head 1.1s infinite', idle: 'head-idle 5s 1s infinite' },
    ],
  },
  rise: {
    label: 'Ціна зросла',
    use: 'Сповіщення, рядки мереж',
    parts: [
      { d: 'M4 17l6-6 4 4 6-6', draw: true, tap: 'trace .6s ease-out', hold: 'trace 1.1s ease-in-out infinite' },
      { d: 'M20 14V9h-5', o: '20px 9px', tap: 'head .6s', hold: 'head 1.1s infinite' },
    ],
  },
  flag: {
    label: 'Країна',
    use: 'Шапка: де шукаємо ціни',
    parts: [{ d: 'M5 21V3' }, { d: flagD(0, 0), tap: 'hoist .7s ease-out, wave-once 1s linear', hold: 'flutter .9s linear infinite', idle: 'flutter-idle 5s linear 1s infinite' }],
  },
  currency: {
    label: 'Валюта',
    use: 'Шапка: у чому показані ціни',
    parts: [{ d: 'M3 6.5h18v11H3V6.5Z' }, { d: 'M6.5 9.5v.01M17.5 14.5v.01' }, { d: ring(12, 12, 2.5), tint: 'cool', tap: 'flip .5s', hold: 'flip .8s infinite' }],
  },
  clock: {
    label: 'Оновлено',
    use: 'Рядок довіри, мережі',
    parts: [
      { d: ring(12, 12, 9) },
      { d: 'M12 7v5', tap: 'spin .6s ease-in-out', hold: 'spin .8s linear infinite', idle: 'spin 12s steps(12) infinite' },
      { d: 'M12 12l3 3', hold: 'spin 9.6s linear infinite' },
      // Втулка: стрілки сходяться в круглому центрі, а не квадратними кінцями
      { d: ring(12, 12, 0.45), fill: true },
    ],
  },
  check: { label: 'Готово', use: 'Вибір, «Ви стежите»', parts: [{ d: 'M5 12.5 9.5 17 19 7', draw: true, tap: 'draw .4s ease-out', hold: 'beat .9s infinite' }] },
  plus: {
    label: 'Додати',
    use: 'Кількість, порівняння',
    // Ті самі дві лінії перетікають у галочку й назад; затиснутий — галочка, поки тримаєш
    tint: 'acc',
    noPop: true,
    morph: plusCheck,
    parts: [],
  },
  minus: { label: 'Прибрати', use: 'Кількість', parts: [{ d: 'M5 12h14', tap: 'scalex .4s', hold: 'scalex .8s infinite' }] },
  info: { label: 'Пояснення', use: '«Як ми рахуємо ціни»', parts: [{ d: ring(12, 12, 9) }, { d: 'M12 7.75v.01', tint: 'acc', tap: 'hop .45s', hold: 'hop .7s infinite' }, { d: 'M12 11v5.5', tint: 'acc' }] },
  alert: {
    label: 'Увага',
    use: 'Помилки, застарілі ціни',
    g: { tap: 'shake .4s', hold: 'shake .5s infinite' },
    parts: [{ d: 'M12 3.5 21.5 20h-19L12 3.5Z', spot: 'sun' }, { d: 'M12 3.5 21.5 20h-19L12 3.5Z' }, { d: 'M12 9.5V13' }, { d: 'M12 16.25v.01', idle: 'blink 2.4s infinite' }],
  },
  trash: {
    label: 'Видалити',
    use: 'Обране, сповіщення',
    parts: [
      { d: 'M4 6.5h16M9 6.5V4h6v2.5', o: '20px 6.5px', tap: 'lid .5s', hold: 'lid-open .25s forwards' },
      { d: 'M6 9.5l1 11h10l1-11', hold: 'shake .5s .25s infinite' },
    ],
  },
  sliders: {
    label: 'Налаштування',
    use: 'Профіль',
    parts: [
      { d: 'M4 7h9M17 7h3' },
      { d: 'M15 5v4', dx: -3, tap: 'slide .45s', hold: 'slide .9s infinite' },
      { d: 'M4 17h3M11 17h9' },
      { d: 'M9 15v4', dx: 3, tap: 'slide .45s', hold: 'slide .9s infinite' },
    ],
  },
  logout: { label: 'Вийти', use: 'Профіль', parts: [{ d: 'M10 4H4v16h6' }, { d: 'M14 8l4 4-4 4M18 12H9.5', tap: 'right .45s', hold: 'right .8s infinite' }] },
  external: { label: 'На сайт мережі', use: 'Рядок мережі', parts: [{ d: 'M18 14v6H4V6h6' }, { d: 'M14 4h6v6M20 4l-8.5 8.5', dx: 2, dy: -2, tap: 'out .45s', hold: 'out .8s infinite' }] },
} satisfies Record<string, Def>;

export type IconName = keyof typeof ICONS | keyof typeof ICONS_V1;
type Name2 = keyof typeof ICONS;

/** Ключові кадри руху іконок; підключаються один раз, React піднімає їх у head */
const MOTION_CSS = `
.om-live{transition:transform .14s cubic-bezier(.3,.7,.4,1)}
.om-live[data-s=down],.om-live[data-s=hold]{transform:scale(.86)}
@keyframes om-pop{0%{transform:scale(.86)}45%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes om-pulse{0%,100%{scale:1}40%{scale:.9}}
@keyframes om-swing{0%,100%{rotate:0deg}20%{rotate:16deg}40%{rotate:-12deg}60%{rotate:7deg}80%{rotate:-3deg}}
@keyframes om-ring{0%,16%,100%{rotate:0deg}3%{rotate:14deg}6%{rotate:-11deg}9%{rotate:7deg}12%{rotate:-3deg}}
@keyframes om-tilt{0%,100%{rotate:0deg}40%{rotate:-16deg}}
@keyframes om-orbit{0%,100%{translate:1.5px 0}25%{translate:0 1.5px}50%{translate:-1.5px 0}75%{translate:0 -1.5px}}
@keyframes om-left{0%,100%{translate:0 0}40%{translate:-3px 0}}
@keyframes om-right{0%,100%{translate:0 0}40%{translate:3px 0}}
@keyframes om-up{0%,100%{translate:0 0}40%{translate:0 -3px}}
@keyframes om-down{0%,100%{translate:0 0}40%{translate:0 3px}}
@keyframes om-hop{0%,100%{translate:0 0}40%{translate:0 -2.5px}}
@keyframes om-nod{0%,100%{translate:0 0}35%{translate:0 1.5px}}
@keyframes om-out{0%,100%{translate:0 0}45%{translate:var(--dx) var(--dy)}}
@keyframes om-slide{0%,100%{translate:0 0}45%{translate:var(--dx) 0}}
@keyframes om-spin{to{rotate:360deg}}
@keyframes om-beat{0%,60%,100%{scale:1}15%{scale:1.2}30%{scale:.96}45%{scale:1.1}}
@keyframes om-grow{0%,100%{scale:1}50%{scale:1.2}}
@keyframes om-scalex{0%,100%{scale:1 1}50%{scale:.55 1}}
@keyframes om-flip{0%,100%{scale:1 1}50%{scale:-1 1}}
@keyframes om-shake{0%,100%{translate:0 0}20%{translate:-1.5px 0}40%{translate:1.5px 0}60%{translate:-1px 0}80%{translate:1px 0}}
@keyframes om-blink{0%,40%,60%,100%{opacity:1}50%{opacity:0}}
@keyframes om-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes om-scan{0%{translate:0 -6px;opacity:0}15%,85%{opacity:1}100%{translate:0 6px;opacity:0}}
@keyframes om-scan-idle{0%{translate:0 -6px;opacity:0}4%,26%{opacity:1}30%,100%{translate:0 6px;opacity:0}}
@keyframes om-hoist{0%{translate:0 7px}70%{translate:0 -.6px}100%{translate:0 0}}
${flagFrames('flutter', [['0%', 0, 1.6], ['25%', Q, 1.6], ['50%', 2 * Q, 1.6], ['75%', 3 * Q, 1.6], ['100%', 4 * Q, 1.6]])}
${flagFrames('wave-once', [['0%', 0, 0], ['20%', Q, 1.6], ['40%', 2 * Q, 1.6], ['60%', 3 * Q, 1.1], ['80%', 4 * Q, 0.5], ['100%', 5 * Q, 0]])}
${flagFrames('flutter-idle', [['0%', 0, 0], ['6%', Q, 1.2], ['12%', 2 * Q, 1.2], ['18%', 3 * Q, 0.8], ['24%', 4 * Q, 0.35], ['30%', 5 * Q, 0], ['100%', 5 * Q, 0]])}
@keyframes om-twist{0%{rotate:0deg;scale:1}45%{rotate:108deg;scale:.74}72%{rotate:84deg;scale:1.06}100%{rotate:90deg;scale:1}}
@keyframes om-trace{0%{stroke-dashoffset:1}60%,100%{stroke-dashoffset:0}}
@keyframes om-head{0%,45%{scale:0}65%{scale:1.3}80%{scale:.95}100%{scale:1}}
@keyframes om-trace-idle{0%{stroke-dashoffset:0}1%{stroke-dashoffset:1}12%,100%{stroke-dashoffset:0}}
@keyframes om-head-idle{0%{scale:1}1%,8%{scale:0}12%{scale:1.3}15%,100%{scale:1}}
@keyframes om-land{0%{translate:0 -5px;scale:1}40%{translate:0 0;scale:1}55%{scale:1.12 .84}75%{scale:.95 1.05}100%{translate:0 0;scale:1}}
@keyframes om-hop-land{0%,100%{translate:0 0;scale:1}12%{scale:1.1 .86}45%{translate:0 -4px;scale:.96 1.04}75%{translate:0 0;scale:1}85%{scale:1.06 .9}}
@keyframes om-ripple{0%,40%{opacity:0;scale:.3 1}55%{opacity:1;scale:1 1}100%{opacity:0;scale:1.5 1}}
@keyframes om-ripple-loop{0%,75%{opacity:0;scale:.3 1}85%{opacity:1;scale:1 1}100%{opacity:0;scale:1.4 1}}
@keyframes om-wiggle{0%,100%{rotate:0deg}25%{rotate:-10deg}55%{rotate:7deg}80%{rotate:-3deg}}
@keyframes om-wiggle-idle{0%,14%,100%{rotate:0deg}3.5%{rotate:-10deg}7%{rotate:7deg}10.5%{rotate:-3deg}}
@keyframes om-lid{0%,100%{rotate:0deg;translate:0 0}40%{rotate:16deg;translate:0 -2px}}
@keyframes om-lid-open{to{rotate:16deg;translate:0 -2px}}
@media (prefers-reduced-motion:reduce){.om-live,.om-live *{animation:none!important;transition:none!important}}
`;

type State = 'rest' | 'down' | 'hold' | 'tap' | 'release';
const HOLD_MS = 420;

type Track = [number, number][];
const TO_CHECK = 420;
const TO_PLUS = 450;
/** Удар на галочці: різко більша, легкий відскок нижче норми, на місце */
const POP: Track = [
  [0, 1],
  [110, 1.22],
  [230, 0.95],
  [330, 1],
];
const shift = (track: Track, by: number): Track => track.map(([ms, v]) => [ms + by, v]);

/** Значення доріжки в момент e: лінійно (morph має власне згасання) або з плавним кроком (масштаб) */
function sample(track: Track, e: number, smooth: boolean) {
  if (e <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    if (e < track[i][0]) {
      const [a, va] = track[i - 1];
      const [b, vb] = track[i];
      const x = (e - a) / (b - a);
      return va + (vb - va) * (smooth ? x * x * (3 - 2 * x) : x);
    }
  }
  return track[track.length - 1][1];
}

/** Перетікання ліній за станом натискання: тап — швидко в галочку, удар, назад у плюс; затиснув — у галочку
 *  з ударом; відпустив — назад. Анімація не обривається, коли натискання повертається в спокій: її скасовує
 *  лише новий жест. */
function MorphLines({ k, n, shape }: { k: State; n: number; shape: (t: number) => Line[] }) {
  const [view, setView] = useState({ t: 0, scale: 1 });
  const cur = useRef(0);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    if (k !== 'tap' && k !== 'hold' && k !== 'release') return;
    cancelAnimationFrame(raf.current);
    const t0 = cur.current;
    let morph: Track;
    let scale: Track = [[0, 1]];
    if (k === 'release') {
      morph = [
        [0, t0],
        [TO_PLUS * t0, 0],
      ];
    } else {
      const there = TO_CHECK * (1 - t0);
      const popEnd = there + POP[POP.length - 1][0];
      scale = shift(POP, there);
      morph =
        k === 'tap'
          ? [
              [0, t0],
              [there, 1],
              [popEnd, 1],
              [popEnd + TO_PLUS, 0],
            ]
          : [
              [0, t0],
              [there, 1],
            ];
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cur.current = k === 'hold' ? 1 : 0;
      raf.current = requestAnimationFrame(() => setView({ t: cur.current, scale: 1 }));
      return;
    }
    const start = performance.now();
    const end = Math.max(morph[morph.length - 1][0], scale[scale.length - 1][0]);
    const tick = (now: number) => {
      const e = now - start;
      cur.current = sample(morph, e, false);
      setView({ t: cur.current, scale: sample(scale, e, true) });
      if (e < end) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [k, n]);
  return (
    <g style={{ scale: view.scale, transformOrigin: '12px 12px', transformBox: 'view-box' }}>
      {shape(view.t).map((p, i) => (
        <path key={i} d={lineD(p)} />
      ))}
    </g>
  );
}

/** Стан натискання: слухає найближчу кнопку (або батька) — тиснуть зазвичай не саму іконку */
function usePress(on: boolean) {
  const ref = useRef<SVGSVGElement>(null);
  const [s, setS] = useState<{ k: State; n: number }>({ k: 'rest', n: 0 });
  useEffect(() => {
    const svg = ref.current;
    const host = svg?.closest<HTMLElement>('button, [data-press]') ?? svg?.parentElement;
    if (!on || !host) return;
    let st: State = 'rest';
    let hold = 0;
    let back = 0;
    const set = (k: State) => {
      st = k;
      setS((p) => ({ k, n: p.n + 1 }));
    };
    const down = () => {
      clearTimeout(back);
      set('down');
      hold = window.setTimeout(() => set('hold'), HOLD_MS);
    };
    const up = () => {
      if (st !== 'down' && st !== 'hold') return;
      clearTimeout(hold);
      set(st === 'hold' ? 'release' : 'tap');
      back = window.setTimeout(() => set('rest'), 900);
    };
    const leave = () => {
      if (st !== 'down' && st !== 'hold') return;
      clearTimeout(hold);
      set('rest');
    };
    const key = (e: KeyboardEvent) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
      if (e.type === 'keydown') down();
      else up();
    };
    host.addEventListener('pointerdown', down);
    host.addEventListener('pointerup', up);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointercancel', leave);
    host.addEventListener('keydown', key);
    host.addEventListener('keyup', key);
    return () => {
      clearTimeout(hold);
      clearTimeout(back);
      host.removeEventListener('pointerdown', down);
      host.removeEventListener('pointerup', up);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointercancel', leave);
      host.removeEventListener('keydown', key);
      host.removeEventListener('keyup', key);
    };
  }, [on]);
  return [ref, on ? s : { k: 'rest' as State, n: 0 }] as const;
}

const motion = (a: string | undefined, o = '12px 12px'): CSSProperties => ({
  transformOrigin: o,
  transformBox: 'view-box',
  animation: a
    // кома всередині cubic-bezier(…) не розділяє анімації
    ?.split(/,(?![^(]*\))/)
    .map((x) => x.trim().replace(/^(\S+)/, 'om-$1'))
    .join(', '),
});

const svgProps = (size: number, className: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  // Рух може виходити за 24 px (стрибок, підйом) — не обрізаємо
  overflow: 'visible',
  className: `shrink-0 ${className}`,
  'aria-hidden': true,
});

/**
 * Іконка. v — набір (1 — перший, 2 — розділений). live — відгук на натискання і затискання
 * найближчої кнопки; idle — рух у спокої, де він є.
 */
export function Glyph({ name, size = 24, className = '', v = 2, live = false, idle = false }: { name: IconName; size?: number; className?: string; v?: 1 | 2; live?: boolean; idle?: boolean }) {
  const [ref, s] = usePress(live && v === 2);
  const def: Def | undefined = v === 2 && name in ICONS ? ICONS[name as Name2] : undefined;
  if (!def) {
    const old = ICONS_V1[name as keyof typeof ICONS_V1] ?? ICONS_V1.search;
    return <svg {...svgProps(size, className)}>{old.d}</svg>;
  }
  const phase = s.k === 'tap' ? 'tap' : s.k === 'hold' ? 'hold' : s.k === 'release' ? 'release' : s.k === 'rest' && idle ? 'idle' : undefined;
  const pop = !def.noPop && (s.k === 'tap' || s.k === 'release');
  return (
    <>
      {(live || idle) && (
        <style href="om-icon-motion" precedence="default">
          {MOTION_CSS}
        </style>
      )}
      <svg ref={ref} {...svgProps(size, `om-live ${className}`)} data-s={s.k} style={{ ...(pop ? { animation: 'om-pop .42s ease-out' } : {}), ...(def.tint ? { stroke: `var(--tint-${def.tint}, currentColor)` } : {}) }}>
        {def.morph && <MorphLines k={s.k} n={s.n} shape={def.morph} />}
        <g key={s.n} style={motion(phase && def.g?.[phase], def.o)}>
          {def.parts.map((p, i) => (
            <path
              key={i}
              d={p.d}
              fill={p.spot ? `var(--tint-${p.spot}, none)` : p.fill ? (p.tint ? `var(--tint-${p.tint}, currentColor)` : 'currentColor') : undefined}
              stroke={p.spot ? 'none' : p.tint ? `var(--tint-${p.tint}, currentColor)` : undefined}
              pathLength={p.draw ? 1 : undefined}
              strokeDasharray={p.draw ? '1 1' : undefined}
              style={{ ...motion(phase && p[phase], p.o ?? def.o), opacity: p.hide ? 0 : undefined, ['--dx' as string]: `${p.dx ?? 0}px`, ['--dy' as string]: `${p.dy ?? 0}px` }}
            />
          ))}
        </g>
      </svg>
    </>
  );
}

const IDLE = new Set((Object.keys(ICONS) as Name2[]).filter((n) => {
  const d: Def = ICONS[n];
  return d.g?.idle || d.parts.some((p) => p.idle);
}));

/** Фрейм із набором: кожна іконка в трьох розмірах, назва й де вживається. У наборі 2 — тисніть і затискайте. */
export function IconSet({ v = 2 }: { v?: 1 | 2 }) {
  const names = (v === 1 ? Object.keys(ICONS_V1) : Object.keys(ICONS)) as IconName[];
  const info = (n: IconName) => (v === 1 ? ICONS_V1[n as keyof typeof ICONS_V1] : ICONS[n as Name2]);
  // Набір 2 — з акцентними вкрапленнями з кола «Палітра 3»
  const accent = customVars(useAccent());
  return (
    <div className="w-[1080px] bg-white p-8 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" style={v === 2 ? accent : undefined}>
      <div className="mb-6 flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">
          Іконки · набір {v} · {names.length}
        </h2>
        <span className="text-right text-[13px] text-[#767676]">
          {v === 1
            ? 'сітка 24 · лінія 1,75 · прямі кінці · 16 / 20 / 24 px'
            : 'частини не торкаються · натисніть — відгук, затисніть — довга дія · «у спокої» — рухаються й без дотику'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-px bg-[#e5e5e5]">
        {names.map((n) => {
          const body = (
            <>
              <div className="flex items-end gap-3 text-[#111]">
                <Glyph name={n} v={v} size={16} live={v === 2} />
                <Glyph name={n} v={v} size={20} live={v === 2} />
                <Glyph name={n} v={v} size={24} live={v === 2} idle={v === 2 && IDLE.has(n as Name2)} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[14px] font-semibold">
                  {info(n).label}
                  {v === 2 && IDLE.has(n as Name2) && <span className="border border-[#9a9a9a] px-1 text-[10px] leading-[14px] font-semibold text-[#555]">у спокої</span>}
                </div>
                <div className="truncate text-[12px] text-[#767676]">{info(n).use}</div>
                <div className="font-mono text-[11px] text-[#9a9a9a]">{n}</div>
              </div>
            </>
          );
          return v === 1 ? (
            <div key={n} className="flex items-center gap-4 bg-white p-4">
              {body}
            </div>
          ) : (
            <button key={n} type="button" className="flex items-center gap-4 bg-white p-4 text-left select-none hover:bg-[#f5f5f5] active:bg-[#ececec]">
              {body}
            </button>
          );
        })}
      </div>
    </div>
  );
}
