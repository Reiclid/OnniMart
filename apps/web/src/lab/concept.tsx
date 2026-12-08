'use client';

import type { CSSProperties, ReactNode } from 'react';
import { ProductImage } from '@/components/ProductImage';
import { CARD_W, type LabProduct } from './card';
import { handArrow, handCircle, handLine, handRect, Ink, Planet, rng, ruler, saw, scribble } from './sketch';

/**
 * Концепт «креслення»: проста форма, перевантажене наповнення. Пласке тло, тонкі лінії від руки,
 * виноски, лінійки, хвилясті «рукописні» рядки, розріджені вузькі капітелі. Кнопки — прямі
 * або зі зрізаним кутом, без «таблеток».
 */

export interface Palette {
  id: string;
  name: string;
  ground: string;
  ink: string;
  accent: string;
  /** Світле тло: фото множиться, а не висвітлюється */
  light: boolean;
  /** Фарба поверх тла: прозорість і режим змішування шуму */
  grain: number;
  note: string;
}

export const PALETTES: Palette[] = [
  { id: 'cobalt', name: 'Кобальт', ground: '#0a4bff', ink: '#f4f1e6', accent: '#ff5b1f', light: false, grain: 0.18, note: 'синій креслярський, біла крейда, помаранчева орбіта' },
  { id: 'night', name: 'Нічна фарба', ground: '#141a22', ink: '#ebe3cf', accent: '#ff4f1a', light: false, grain: 0.55, note: 'темна фарба шарами, кремовий, сигнальний помаранч' },
  { id: 'mist', name: 'Туман', ground: '#c3c6bf', ink: '#131313', accent: '#0a4bff', light: true, grain: 0.45, note: 'сірий туман, графіт, кобальт як акцент' },
];

/** Розріджені вузькі капітелі (Bahnschrift на Windows) */
export const COND: CSSProperties = { fontFamily: "Bahnschrift, 'DIN Condensed', 'Arial Narrow', sans-serif", fontStretch: 'condensed', textTransform: 'uppercase' };
/** Друковані літери від руки */
export const HAND: CSSProperties = { fontFamily: "'Segoe Print', 'Ink Free', 'Bradley Hand', cursive", textTransform: 'uppercase' };

const vars = (p: Palette): CSSProperties => ({ ['--ground' as string]: p.ground, ['--ink' as string]: p.ink, ['--accent' as string]: p.accent, background: p.ground, color: p.ink });

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

/**
 * Фото → контур: сірий, оператор Лапласа, сила краю → прозорість кольору чорнила.
 * Біле тло фото не має країв і зникає, лишається «малюнок» товару.
 */
export function ConceptDefs() {
  return (
    <svg width={0} height={0} className="absolute" aria-hidden>
      {PALETTES.map((p) => {
        const [r, g, b] = hex(p.ink);
        return (
          <filter key={p.id} id={`edges-${p.id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feConvolveMatrix order={3} kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha />
            <feColorMatrix type="matrix" values={`0 0 0 0 ${r.toFixed(3)} 0 0 0 0 ${g.toFixed(3)} 0 0 0 0 ${b.toFixed(3)} 2.6 2.6 2.6 0 -0.12`} />
          </filter>
        );
      })}
    </svg>
  );
}

/** Шум фарби поверх тла: витягнутий по горизонталі, як мазки валиком */
function Grain({ p, seed = 3 }: { p: Palette; seed?: number }) {
  const id = `grain-${p.id}-${seed}`;
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ mixBlendMode: p.light ? 'multiply' : 'soft-light', opacity: p.grain }} aria-hidden>
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.003 0.045" numOctaves={4} seed={seed} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

/** Розріджений підпис: «І Д - C 9 8 E» */
export function Spaced({ children, size = 10, gap = 0.45, style, className }: { children: ReactNode; size?: number; gap?: number; style?: CSSProperties; className?: string }) {
  return (
    <span className={className} style={{ ...COND, fontSize: size, letterSpacing: `${gap}em`, lineHeight: 1.1, ...style }}>
      {children}
    </span>
  );
}

/** Назва розділу в «крилах» зі смугами швидкості */
export function Wing({ text, w, size = 15 }: { text: string; w: number; size?: number }) {
  const h = 38, s = 40;
  const stripes = [0, 1, 2].map((i) => {
    const y0 = 8 + i * 9, y1 = y0 + 4;
    return `${i * 8 + 5},${y0} ${s + 4 - i * 3},${y0} ${s + 1 - i * 3},${y1} ${i * 8},${y1}`;
  });
  return (
    <div className="relative flex items-center justify-center" style={{ width: w, height: h }}>
      <svg width={w} height={h} className="absolute inset-0" aria-hidden>
        <g fill="currentColor">
          {stripes.map((pts, i) => (
            <polygon key={i} points={pts} />
          ))}
          <g transform={`translate(${w} 0) scale(-1 1)`}>
            {stripes.map((pts, i) => (
              <polygon key={i} points={pts} />
            ))}
          </g>
        </g>
        <polygon points={`${s + 6},2 ${w - s - 6},2 ${w - s - 20},${h - 2} ${s + 20},${h - 2}`} fill="none" stroke="currentColor" />
      </svg>
      <span className="relative italic" style={{ ...COND, fontSize: size, letterSpacing: '0.6em', paddingLeft: '0.6em' }}>
        {text}
      </span>
    </div>
  );
}

/* ——— Кнопки: жодних таблеток ——— */

/** Кутові дужки замість рамки */
export function BracketButton({ children, wide, active }: { children: ReactNode; wide?: boolean; active?: boolean }) {
  const c = 'absolute h-2 w-2 border-current';
  return (
    <button type="button" className={`group relative flex h-8 items-center justify-center px-3 hover:bg-[var(--ink)] hover:text-[var(--ground)] ${wide ? 'w-full' : ''} ${active ? 'bg-[var(--ink)] text-[var(--ground)]' : ''}`}>
      <span className={`${c} top-0 left-0 border-t border-l`} />
      <span className={`${c} top-0 right-0 border-t border-r`} />
      <span className={`${c} bottom-0 left-0 border-b border-l`} />
      <span className={`${c} right-0 bottom-0 border-r border-b`} />
      <Spaced size={11} gap={0.35}>
        {children}
      </Spaced>
    </button>
  );
}

const CHAMFER = 'polygon(9px 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%, 0 9px)';

/** Суцільна плашка зі зрізаними кутами — головна дія */
export function ChamferButton({ children, active }: { children: ReactNode; active?: boolean }) {
  return (
    <button type="button" className={`h-9 px-4 ${active ? 'bg-[var(--accent)] text-[var(--ink)]' : 'bg-[var(--ink)] text-[var(--ground)] hover:bg-[var(--accent)] hover:text-[var(--ink)]'}`} style={{ clipPath: CHAMFER }}>
      <Spaced size={12} gap={0.3}>
        {children}
      </Spaced>
    </button>
  );
}

/** Рамка, як олівцем, з перехльостом ліній на кутах */
export function SketchButton({ children, w = 132, seed = 'btn' }: { children: ReactNode; w?: number; seed?: string }) {
  const h = 34;
  return (
    <button type="button" className="relative flex items-center justify-center hover:text-[var(--accent)]" style={{ width: w, height: h }}>
      <Ink w={w + 8} h={h + 8} className="absolute -top-1 -left-1">
        <path d={handRect(rng(seed), 4, 4, w, h, 4)} />
      </Ink>
      <span className="relative" style={{ ...HAND, fontSize: 12 }}>
        {children}
      </span>
    </button>
  );
}

/** Квадратна кнопка-знак */
export function SquareButton({ glyph, active }: { glyph: 'arrow' | 'plus' | 'search'; active?: boolean }) {
  const d = glyph === 'arrow' ? 'M5 12h13M13 6l6 6-6 6' : glyph === 'plus' ? 'M12 5v14M5 12h14' : 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20';
  return (
    <button type="button" className={`flex h-9 w-9 shrink-0 items-center justify-center border border-current ${active ? 'bg-[var(--ink)] text-[var(--ground)]' : 'hover:bg-[var(--ink)] hover:text-[var(--ground)]'}`}>
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
}

/* ——— Картка товару ——— */

// Символ — сам: ICU сервера пише «грн», браузера — «₴», і гідратація розходиться
const SYMBOL: Record<string, string> = { UAH: '₴', EUR: '€' };
const money = (v: number, currency: string) => `${v.toFixed(2).replace('.', ',')} ${SYMBOL[currency] ?? currency}`;
const PLATE_H = 136;

/** Фото як креслення: контур кольором чорнила + ледь видима заливка */
function Drawing({ product, p, className }: { product: LabProduct; p: Palette; className: string }) {
  if (!product.imageUrl && !product.images.length) return <NoPhoto id={product.id} className={className} />;
  const img = <ProductImage src={product.imageUrl} fallbacks={product.images} className="absolute! inset-0 rounded-none! bg-transparent!" />;
  return (
    <div className={className}>
      <div className="absolute inset-0" style={{ filter: p.light ? 'grayscale(1) contrast(1.2)' : 'grayscale(1) invert(1) contrast(1.4)', mixBlendMode: p.light ? 'multiply' : 'screen', opacity: p.light ? 0.45 : 0.3 }}>
        {img}
      </div>
      <div className="absolute inset-0" style={{ filter: `url(#edges-${p.id})` }}>
        {img}
      </div>
    </div>
  );
}

/** Без фото — проста суцільна фігура в контурі, як на ескізах: коло в квадраті, квадрат у колі */
function NoPhoto({ id, className }: { id: string; className: string }) {
  const r = rng(`np-${id}`), kind = Math.floor(r() * 3), s = 100;
  return (
    <div className={`${className} flex items-center justify-center`}>
      <Ink w={s} h={s}>
        {kind === 0 && <path d={handRect(r, 14, 14, 72, 72, 4)} />}
        {kind !== 0 && <path d={handCircle(r, 50, 50, 40)} />}
        <g fill="currentColor" stroke="none">
          {kind === 0 && <circle cx={50} cy={50} r={20} />}
          {kind === 1 && <rect x={34} y={34} width={32} height={32} />}
          {kind === 2 && <path d="M28 60a22 22 0 0 1 44 0z" />}
        </g>
      </Ink>
    </div>
  );
}

export function ConceptCard({ product, p, index }: { product: LabProduct; p: Palette; index: number }) {
  const r = rng(product.id), W = CARD_W, H = PLATE_H;
  const sale = product.oldPrice !== null && product.oldPrice > product.price;
  const pct = sale ? Math.round((1 - product.price / product.oldPrice!) * 100) : null;
  const dot = { x: W * (0.55 + r() * 0.15), y: H * (0.25 + r() * 0.15) };
  const chains = Math.min(product.chains, 8);
  return (
    <article className="relative flex flex-col gap-1.5" style={{ width: W }}>
      <div className="flex items-baseline justify-between opacity-75">
        <Spaced size={9}>ID-{product.id.slice(0, 8)}</Spaced>
        <Spaced size={9} gap={0.2}>
          №{String(index + 1).padStart(2, '0')}
        </Spaced>
      </div>

      <div className="relative" style={{ height: H }}>
        <Drawing product={product} p={p} className="absolute inset-x-4 inset-y-3" />
        <Ink w={W} h={H} className="absolute inset-0 overflow-visible">
          <path d={handRect(r, 0.5, 0.5, W - 1, H - 1, 4)} />
          <path d={ruler(7, 10, H - 20, 4, true, 2.5)} strokeOpacity={0.6} />
          <path d={`M${W - 10} 6h6v6M${W - 10} ${H - 6}h6v-6`} strokeOpacity={0.8} />
          {pct !== null && (
            <g stroke="var(--accent)">
              <circle cx={dot.x} cy={dot.y} r={3.2} fill="var(--accent)" />
              <path d={handLine(r, dot.x, dot.y, W - 34, H - 22, 0.4)} />
              <path d={`M${W - 34} ${H - 22}h-14`} />
            </g>
          )}
        </Ink>
        {pct !== null && (
          <Spaced size={13} gap={0.15} className="absolute right-2 bottom-1.5 font-bold" style={{ color: 'var(--accent)' }}>
            −{pct}%
          </Spaced>
        )}
        <Spaced size={8} gap={0.3} className="absolute top-3 right-1 opacity-60" style={{ writingMode: 'vertical-rl' }}>
          PL-{product.chains} · {product.currency}
        </Spaced>
      </div>

      {product.brand && (
        <Spaced size={10} className="opacity-70">
          {product.brand}
        </Spaced>
      )}
      <span className="line-clamp-2 text-[13px] leading-[1.25] font-medium">{product.name}</span>
      <Ink w={W} h={14} className="opacity-45">
        <path d={scribble(r, 0, 4, W * (0.55 + r() * 0.3), 1.6)} />
        <path d={scribble(r, 0, 11, W * (0.25 + r() * 0.2), 1.6)} />
      </Ink>

      <div className="flex items-end gap-2">
        <span className="tabular-nums" style={{ ...COND, fontSize: 28, lineHeight: 0.9, fontWeight: 600, letterSpacing: '0.02em' }}>
          {money(product.price, product.currency)}
        </span>
        {sale && (
          <span className="pb-0.5 text-[11px] tabular-nums line-through opacity-60" style={COND}>
            {money(product.oldPrice!, product.currency)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <span className="flex gap-[3px]">
          {Array.from({ length: chains }, (_, i) => (
            <span key={i} className={`h-[7px] w-[7px] border border-current ${i === 0 ? 'bg-current' : ''}`} />
          ))}
        </span>
        <Spaced size={9} gap={0.25} className="truncate opacity-80">
          {product.chain} · мін. з {product.chains}
        </Spaced>
      </div>

      <div className="mt-1">
        <BracketButton wide>У список</BracketButton>
      </div>
      <Ink w={W} h={8} className="opacity-60">
        <path d={saw(0, 1, W, 7, 5)} />
      </Ink>
    </article>
  );
}

/* ——— Набори для фреймів ——— */

function Sheet({ p, children, width, pad = 28, seed }: { p: Palette; children: ReactNode; width: number; pad?: number; seed?: number }) {
  return (
    <div className="relative isolate overflow-hidden" style={{ ...vars(p), width, padding: pad }}>
      <Grain p={p} seed={seed} />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Картки в трьох палітрах */
export function ConceptCards({ products }: { products: LabProduct[] }) {
  return (
    <div className="flex">
      <ConceptDefs />
      {PALETTES.map((p, pi) => (
        <Sheet key={p.id} p={p} width={CARD_W * 2 + 28 * 2 + 20} seed={pi + 1}>
          <div className="mb-4 flex items-baseline justify-between">
            <Spaced size={12}>{p.name}</Spaced>
            <Spaced size={9} className="opacity-60">
              {p.ground}
            </Spaced>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-6">
            {[0, 1, 2, 3].map((i) => (
              <ConceptCard key={i} product={products[(i + pi) % products.length]} p={p} index={i} />
            ))}
          </div>
        </Sheet>
      ))}
    </div>
  );
}

const UA_CHAINS = ['АТБ', 'Сільпо', 'Novus', 'Auchan', 'Varus', 'Metro', 'Фора', 'МегаМаркет'];
const DE_CHAINS = ['Lidl', 'Kaufland', 'PENNY', 'ALDI', 'Globus', 'Norma'];

/** Стовпчики цін товару по мережах; ціни, крім мінімальної, — ілюстративні */
function PriceChart({ product, w }: { product: LabProduct; w: number }) {
  const r = rng(`chart-${product.id}`);
  const names = (product.currency === 'EUR' ? DE_CHAINS : UA_CHAINS).filter((c) => c !== product.chain);
  const rows = [{ chain: product.chain, price: product.price }, ...names.slice(0, Math.max(2, Math.min(product.chains, 6)) - 1).map((chain, i) => ({ chain, price: product.price * (1.03 + i * 0.045 + r() * 0.04) }))];
  const max = Math.max(...rows.map((x) => x.price)), lo = product.price * 0.8;
  const H = 150, left = 26, bw = 22, gap = (w - left - rows.length * bw) / (rows.length + 0.5);
  return (
    <div>
      <Spaced size={10} gap={0.3}>
        Ціна в мережах, {product.currency}
      </Spaced>
      <div className="relative mt-2" style={{ height: H + 36 }}>
        <Ink w={w} h={H + 4} className="absolute top-0 left-0">
          <path d={ruler(left - 4, 0, H, 3, true, 2)} strokeOpacity={0.8} />
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <path key={f} d={`M${left} ${H - f * H}H${w}`} strokeOpacity={0.35} />
          ))}
          <path d={`M${left} ${H}H${w}`} />
        </Ink>
        {rows.map((x, i) => {
          const h = ((x.price - lo) / (max - lo)) * (H - 24) + 10, cx = left + gap * (i + 0.5) + bw * i;
          return (
            <div key={x.chain} className="absolute flex flex-col items-center" style={{ left: cx - 14, width: bw + 28, bottom: 36 }}>
              <Spaced size={8} gap={0.1} className="mb-1 tabular-nums">
                {x.price.toFixed(2)}
              </Spaced>
              <span style={{ width: bw, height: h, background: i === 0 ? 'var(--accent)' : 'var(--ink)' }} />
              <span className="absolute -bottom-6 border border-current px-1 whitespace-nowrap">
                <Spaced size={7} gap={0.15}>
                  {x.chain}
                </Spaced>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const CATEGORIES: [string, 'disc' | 'square' | 'tri' | 'half' | 'ring'][] = [
  ['Молоко', 'disc'],
  ['Хліб', 'half'],
  ['Кава', 'square'],
  ['Фрукти', 'ring'],
  ['Напої', 'tri'],
];

/** Категорія: контурний квадрат із простою суцільною фігурою */
function Category({ name, shape, seed }: { name: string; shape: (typeof CATEGORIES)[number][1]; seed: string }) {
  const s = 56, r = rng(seed);
  return (
    <button type="button" className="flex flex-col items-center gap-1.5 hover:text-[var(--accent)]">
      <Ink w={s} h={s}>
        <path d={handRect(r, 1, 1, s - 2, s - 2, 3)} />
        <g fill="currentColor" stroke="none">
          {shape === 'disc' && <circle cx={s / 2} cy={s / 2} r={13} />}
          {shape === 'square' && <rect x={s / 2 - 11} y={s / 2 - 11} width={22} height={22} />}
          {shape === 'tri' && <polygon points={`${s / 2},${s / 2 - 14} ${s / 2 + 14},${s / 2 + 11} ${s / 2 - 14},${s / 2 + 11}`} />}
          {shape === 'half' && <path d={`M${s / 2 - 15} ${s / 2 + 7}a15 15 0 0 1 30 0z`} />}
        </g>
        {shape === 'ring' && <path d={handCircle(r, s / 2, s / 2, 13)} strokeWidth={3} />}
      </Ink>
      <Spaced size={8} gap={0.3}>
        {name}
      </Spaced>
    </button>
  );
}

/** Шар приміток під вмістом: радари, лінійки, дати, координати, стрілки — «перевантаження» */
function Annotations({ seed, w, h, p }: { seed: string; w: number; h: number; p: Palette }) {
  const r = rng(seed);
  const notes = ['08.12.2026', '14 МЕРЕЖ', '48.92°N 24.71°E', 'UAH / EUR', 'Δ −5,41', 'PL-2026', 'v2 · ескіз', '40% → 16%'];
  return (
    <div className="pointer-events-none absolute inset-0 opacity-35" aria-hidden>
      <Ink w={w} h={h}>
        {[70, 120, 170].map((rad) => (
          <path key={rad} d={handCircle(r, w - 40, 250, rad)} strokeDasharray={rad === 120 ? '2 5' : undefined} />
        ))}
        <path d={`M${w - 210} 250H${w}M${w - 40} 80V420`} strokeOpacity={0.6} />
        <path d={ruler(w - 8, 0, h, 6, true, 3)} />
        <path d={ruler(0, h - 2, w, 6, false, -3)} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={scribble(r, 12 + r() * (w - 140), 40 + r() * (h - 80), 40 + r() * 70, 1.4)} />
        ))}
        <path d={handArrow(r, 30, h * 0.42, 90, h * 0.47, 0.3)} stroke={p.accent} />
      </Ink>
      {notes.map((t, i) => (
        <Spaced key={t} size={8} gap={0.3} className="absolute whitespace-nowrap" style={{ left: 6 + r() * (w - 120), top: 30 + ((i + r() * 0.6) / notes.length) * (h - 60), transform: i % 3 === 0 ? 'rotate(-90deg)' : undefined }}>
          {t}
        </Spaced>
      ))}
    </div>
  );
}

const PHONE_W = 390;

/** Головна на телефоні */
export function ConceptHome({ products, p, seed }: { products: LabProduct[]; p: Palette; seed: number }) {
  const hero = products[0], r = rng(`home-${p.id}`), W = PHONE_W, inner = W - 32;
  return (
    <div className="relative isolate overflow-hidden" style={{ ...vars(p), width: W }}>
      <Grain p={p} seed={seed} />
      <Annotations seed={`ann-${p.id}`} w={W} h={1700} p={p} />
      <div className="relative flex flex-col gap-6 px-4 pt-4 pb-6">
        <div className="flex items-baseline justify-between opacity-80">
          <Spaced size={9}>UA · 14 мереж</Spaced>
          <Spaced size={9} className="tabular-nums">
            08.12.2026
          </Spaced>
        </div>
        <Wing text="ОННІМАРТ" w={inner} size={16} />

        <div className="flex gap-2">
          <div className="relative flex h-9 flex-1 items-center px-3">
            <Ink w={inner - 44} h={36} className="absolute inset-0">
              <path d={`M0 6V0h6M${inner - 50} 0h6v6M0 30v6h6M${inner - 50} 36h6v-6`} />
              <path d={scribble(r, 120, 18, 90, 1.2)} strokeOpacity={0.35} />
            </Ink>
            <Spaced size={11} gap={0.3} className="opacity-70">
              Шукати товар
            </Spaced>
          </div>
          <SquareButton glyph="search" active />
        </div>

        <div className="relative grid grid-cols-[1fr_150px] gap-2">
          <div>
            <Spaced size={13} gap={0.55}>
              Пояснення
            </Spaced>
            <p className="mt-2 text-[10px] leading-[1.45]" style={HAND}>
              Один товар — усі його смаки й фасування. Ціни 14 мереж України й Німеччини, щодня, без перерахунку валют.
            </p>
            <Ink w={170} h={30} className="mt-2 opacity-60">
              <path d={scribble(r, 0, 6, 150, 1.5)} />
              <path d={scribble(r, 0, 16, 120, 1.5)} />
              <path d={scribble(r, 0, 26, 70, 1.5)} />
            </Ink>
          </div>
          <div className="relative -mt-4 -mr-4">
            <Planet seed={`pl-${p.id}`} size={170} accent={p.accent} solid={p.id === 'night'} />
            <Spaced size={8} gap={0.25} className="absolute right-3 bottom-4 font-bold" style={{ color: p.accent }}>
              Орбіта знижок
            </Spaced>
          </div>
        </div>

        <div className="flex justify-between">
          {CATEGORIES.map(([name, shape]) => (
            <Category key={name} name={name} shape={shape} seed={`${p.id}-${name}`} />
          ))}
        </div>

        <div className="relative">
          <PriceChart product={hero} w={inner} />
          <Ink w={60} h={50} className="absolute -top-2 right-0" style={{ color: p.accent }}>
            <path d={handArrow(r, 55, 5, 12, 40, -0.35)} />
          </Ink>
        </div>

        <div className="flex items-baseline justify-between">
          <Spaced size={13} gap={0.5}>
            Найдешевше сьогодні
          </Spaced>
          <Spaced size={9} className="opacity-60">
            {products.length} шт
          </Spaced>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-6">
          {products.slice(1, 5).map((x, i) => (
            <ConceptCard key={x.id} product={x} p={p} index={i} />
          ))}
        </div>

        <nav className="grid grid-cols-4 gap-2">
          {['Головна', 'Пошук', 'Список', 'Я'].map((t, i) => (
            <span key={t} className={`flex h-10 items-center justify-center border border-current ${i === 0 ? 'bg-[var(--ink)] text-[var(--ground)]' : ''}`}>
              <Spaced size={9} gap={0.3}>
                {t}
              </Spaced>
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function ConceptHomes({ products }: { products: LabProduct[] }) {
  return (
    <div className="flex gap-10">
      <ConceptDefs />
      {PALETTES.map((p, i) => (
        <ConceptHome key={p.id} products={products} p={p} seed={i + 7} />
      ))}
    </div>
  );
}

/** Набір: палітри, шрифти, кнопки, фігури */
export function ConceptKit() {
  const p = PALETTES[0], r = rng('kit');
  return (
    <Sheet p={p} width={1240} pad={36} seed={11}>
      <Wing text="НАБІР ЕЛЕМЕНТІВ" w={560} size={17} />
      <div className="mt-8 grid grid-cols-[360px_1fr_330px] gap-12">
        <section className="flex flex-col gap-5">
          <Spaced size={12} gap={0.55}>
            Палітри
          </Spaced>
          {PALETTES.map((x) => (
            <div key={x.id} className="flex items-center gap-3">
              {[x.ground, x.ink, x.accent].map((c, i) => (
                <span key={i} className="relative h-12 w-12 border border-current" style={{ background: c }} />
              ))}
              <div className="flex flex-col gap-1">
                <Spaced size={11}>{x.name}</Spaced>
                <span className="text-[10px] opacity-70" style={HAND}>
                  {x.note}
                </span>
              </div>
            </div>
          ))}
          <p className="mt-2 text-[10px] leading-[1.5] opacity-80" style={HAND}>
            Жодних «таблеток»: кути прямі або зрізані. Жодного фіолетово-синього градієнта — кольори пласкі, як фарба.
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <Spaced size={12} gap={0.55}>
            Шрифти
          </Spaced>
          <Spaced size={26} gap={0.55}>
            Пояснення
          </Spaced>
          <span className="tabular-nums" style={{ ...COND, fontSize: 56, lineHeight: 0.9, fontWeight: 600 }}>
            31,49 ₴
          </span>
          <span className="text-[15px] font-medium">Coca-Cola Zero 0,5 л — назва товару лишається читабельною</span>
          <p className="max-w-[360px] text-[11px] leading-[1.5]" style={HAND}>
            Друковані літери від руки — для пояснень і приміток. Хвилясті рядки — там, де важливий ритм, а не зміст.
          </p>
          <Ink w={360} h={40} className="opacity-70">
            <path d={scribble(r, 0, 8, 320, 2)} />
            <path d={scribble(r, 0, 22, 260, 2)} />
            <path d={scribble(r, 0, 36, 140, 2)} />
          </Ink>
          <div className="flex gap-6 opacity-80">
            <Spaced size={12} gap={0.5}>
              JM-1 2000
            </Spaced>
            <Spaced size={12} gap={0.5}>
              ID-C98E4410
            </Spaced>
            <Spaced size={12} gap={0.2}>
              40°C → 16°C
            </Spaced>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <Spaced size={12} gap={0.55}>
            Кнопки
          </Spaced>
          {(
            [
              ['Дужки', <BracketButton key="a">У список</BracketButton>, <BracketButton key="b" active>У списку</BracketButton>],
              ['Зрізаний кут', <ChamferButton key="a">Порівняти</ChamferButton>, <ChamferButton key="b" active>Порівняти</ChamferButton>],
              ['Олівець', <SketchButton key="a" seed="k1">Усі мережі</SketchButton>, <SketchButton key="b" seed="k2" w={100}>Ще 24</SketchButton>],
              ['Знак', <SquareButton key="a" glyph="arrow" />, <SquareButton key="b" glyph="plus" active />],
            ] as const
          ).map(([label, a, b]) => (
            <div key={label} className="flex items-center gap-4">
              <span className="w-20 text-[9px] opacity-70" style={HAND}>
                {label}
              </span>
              {a}
              {b}
            </div>
          ))}
          <span className="text-[9px] opacity-70" style={HAND}>
            праворуч — натиснута / вибрана
          </span>
        </section>
      </div>

      <div className="mt-10 flex items-end gap-10">
        <Ink w={90} h={90}>
          <rect x={4} y={4} width={82} height={82} />
          <circle cx={45} cy={45} r={24} fill="currentColor" />
        </Ink>
        <Ink w={90} h={90}>
          <path d={handCircle(r, 45, 45, 40)} />
          <rect x={30} y={30} width={30} height={30} fill="currentColor" stroke="none" />
        </Ink>
        <div className="relative" style={{ width: 200, height: 90 }}>
          <Ink w={200} h={90}>
            <circle cx={20} cy={20} r={12} fill="currentColor" stroke="none" />
            <path d={handLine(r, 28, 30, 90, 70, 0.5)} />
            <path d={scribble(r, 96, 62, 90, 1.6)} />
            <path d={scribble(r, 96, 74, 70, 1.6)} />
            <path d="M44 20h10M60 20h10M76 20h10" />
          </Ink>
        </div>
        <Ink w={140} h={90}>
          <path d={handArrow(r, 10, 80, 130, 20, 0.35, 10)} />
        </Ink>
        <Ink w={160} h={90}>
          <path d={ruler(4, 30, 150, 5, false, 5)} />
          <path d={saw(4, 70, 150, 8, 7)} />
        </Ink>
        <Planet seed="kit-planet" size={150} accent={p.accent} />
        <div className="flex flex-col gap-2">
          <Ink w={120} h={90}>
            {[16, 30, 44].map((rad) => (
              <path key={rad} d={handCircle(r, 60, 45, rad)} strokeDasharray={rad === 30 ? '2 4' : undefined} />
            ))}
            <path d="M8 45h104M60 0v90" strokeOpacity={0.6} />
            <circle cx={78} cy={30} r={3} fill={p.accent} stroke="none" />
          </Ink>
        </div>
      </div>
    </Sheet>
  );
}
