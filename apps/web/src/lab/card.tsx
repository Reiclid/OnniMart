'use client';

import { useRef, useState } from 'react';
import { ProductImage } from '@/components/ProductImage';
import { INTL_LOCALE, translate, type Locale } from '@/i18n';
import { useFoil } from './foil';
import { ROUND, SIZE, Sticker, type StickerType } from './stickers';

/** Товар для лабораторії: з API, якщо він працює, інакше — зразки (page.tsx) */
export interface LabProduct {
  id: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  images: string[];
  price: number;
  oldPrice: number | null;
  currency: string;
  chain: string;
  chains: number;
}

/** Фото в картці 173 px завширшки (колонка masonry на телефоні 390) */
export const CARD_W = 173;
const PHOTO_H = 148;

/** FNV-1a: стабільне число з id — однаковий товар завжди має ті самі кути й зсуви наклейок */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Де клеїти наклейку на фото: круглі — у верхній кут, ярлики — у нижній; кут [−12°; 12°],
 * зсув ±4 px — від id. Виступ за край картки ≤ 4 px, щоб сусіди в masonry не зачіпались.
 */
export function placement(id: string, type: StickerType, slot: number) {
  const h = hash(`${id}:${type}`);
  const round = ROUND.includes(type);
  const [w, hh] = SIZE[type];
  // бік — від товару, друга наклейка того ж ряду йде на протилежний бік
  const left = ((hash(id) & 1) ^ (slot & 1)) === 1;
  const rotate = (((h >>> 1) % 2401) / 100 - 12) * (type === 'cheapest' ? 0.5 : 1);
  const jx = ((h >>> 13) % 9) - 4, jy = ((h >>> 17) % 9) - 4;
  if (round) return { rotate, left: left ? -4 + jx * 0.5 : CARD_W - w + 4 + jx * 0.5, top: -10 + jy * 0.5 };
  if (type === 'cheapest') return { rotate, left: left ? 2 : CARD_W - w - 2, top: PHOTO_H - hh + 6 };
  return { rotate, left: left ? 6 + jx : CARD_W - w - 6 + jx, top: PHOTO_H - hh - 4 + jy * 0.5 };
}

/** Знак валюти темним золотом на папері (фольга, метал 3) */
export function CurrencyGlyph({ symbol, size = 17 }: { symbol: string; size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useFoil(
    ref,
    [
      {
        draw: ({ G, w, h, font }) => {
          G.font = font(800, size);
          G.fillText(symbol, w / 2, h / 2 + size * 0.04);
        },
        metal: 3,
        dome: size * 0.035,
      },
    ],
    `${symbol}|${size}`,
  );
  return (
    <span ref={ref} className="inline-block font-extrabold leading-none text-[#8a6418] [.foil-on_&]:text-transparent" style={{ fontSize: size, padding: '0 1px' }}>
      {symbol}
    </span>
  );
}

/** Частини ціни за правилами мови: ціле, копійки, знак і де він стоїть (en: «€1.19», uk: «31,49 ₴») */
export function priceParts(value: number, currency: string, locale: Locale) {
  const parts = new Intl.NumberFormat(INTL_LOCALE[locale], { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(value);
  const at = (t: string) => parts.findIndex((p) => p.type === t);
  return {
    whole: parts.filter((p) => p.type === 'integer' || p.type === 'group').map((p) => p.value).join(''),
    cents: parts.find((p) => p.type === 'fraction')?.value ?? '',
    sep: parts.find((p) => p.type === 'decimal')?.value ?? '',
    symbol: parts.find((p) => p.type === 'currency')?.value ?? currency,
    before: at('currency') < at('integer'),
  };
}

export function Price({ value, currency, locale, sale }: { value: number; currency: string; locale: Locale; sale?: boolean }) {
  const p = priceParts(value, currency, locale);
  const glyph = <CurrencyGlyph symbol={p.symbol} />;
  return (
    <span className={`inline-flex items-start gap-0.5 tabular-nums ${sale ? 'text-danger' : 'text-fg'}`}>
      {p.before && <span className="mt-1.5">{glyph}</span>}
      <span className="text-[28px] font-bold leading-[30px] tracking-[-0.02em]">{p.whole}</span>
      {p.cents && (
        <span className="mt-0.5 text-[15px] font-bold leading-4">
          {p.sep}
          {p.cents}
        </span>
      )}
      {!p.before && <span className="mt-1.5">{glyph}</span>}
    </span>
  );
}

/** id товару внизу картки: коротко, клік копіює повний — щоб швидко надіслати, якщо десь помилка */
export function IdRow({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(id).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
      title={id}
      className="flex w-full items-center justify-between border-t-[0.5px] border-dashed border-line-strong px-3 py-1.5 font-mono text-[11px] text-fg-muted hover:text-brand"
    >
      <span>#{id.slice(0, 8)}</span>
      {copied ? (
        <span className="font-sans">✓</span>
      ) : (
        <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <rect x="9" y="9" width="12" height="12" rx="1" />
          <path d="M5 15V4a1 1 0 0 1 1-1h11" />
        </svg>
      )}
    </button>
  );
}

/**
 * Картка товару v2 (раніше Figma: Product card v2 156:3077): гострі кути, рамка 0,5 px,
 * ціна цінником, наклейки на фото, внизу «чек» з id.
 */
export function CardV2({ product, stickers = [], locale = 'uk', discount }: { product: LabProduct; stickers?: StickerType[]; locale?: Locale; discount?: number }) {
  const sale = product.oldPrice !== null && product.oldPrice > product.price;
  const pct = discount ?? (sale ? Math.round((1 - product.price / product.oldPrice!) * 100) : 25);
  return (
    <article className="flex flex-col border-[0.5px] border-line-strong bg-surface" style={{ width: CARD_W }}>
      <div className="relative" style={{ height: PHOTO_H }}>
        <ProductImage src={product.imageUrl} fallbacks={product.images} className="absolute! inset-3 rounded-none! bg-transparent!" />
        {stickers.map((type, i) => {
          const p = placement(product.id, type, i);
          return <Sticker key={type} type={type} locale={locale} discount={pct} rotate={p.rotate} className="absolute" style={{ left: p.left, top: p.top }} />;
        })}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 pb-2.5">
        {product.brand && <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-brand">{product.brand}</span>}
        <span className="line-clamp-2 text-body font-medium">{product.name}</span>
        <span className="mt-1 flex items-end gap-2">
          <Price value={product.price} currency={product.currency} locale={locale} sale={sale} />
          {sale && (
            <span className="pb-1 text-body-sm text-fg-muted line-through tabular-nums">
              {new Intl.NumberFormat(INTL_LOCALE[locale], { minimumFractionDigits: 2 }).format(product.oldPrice!)}
            </span>
          )}
        </span>
        <span className="flex items-baseline justify-between gap-2 text-body-sm">
          <span className="truncate font-medium">{product.chain}</span>
          {product.chains > 1 && <span className="shrink-0 text-brand tabular-nums">{translate(locale, 'card.lowestOf', { count: product.chains })}</span>}
        </span>
      </div>
      <IdRow id={product.id} />
    </article>
  );
}
