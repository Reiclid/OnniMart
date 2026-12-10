import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { ListingSummaryDto, ProductSummaryDto } from '@/api/generated/model';
import type { T } from '@/i18n';
import type { Money } from '@/lib/country';
import { formatShown, splitProductName } from '@/lib/format';
import { LinkPending } from './LinkPending';
import { ProductImage } from './ui';

export interface ProductCardData {
  id: string;
  href: string;
  imageUrl: string | null;
  /** Запасні фото з інших карток товару */
  images?: string[];
  name: string;
  price: number | null;
  /** Перед ціною (перекладене): "from" — коли в мережах чи розмірах є дорожчі. Діапазон "min – max" змішував
   *  розміри (0,33 л і 1,75 л) і не влазив у рядок на телефоні */
  from?: string;
  oldPrice?: number | null;
  currency: string;
  /** Валюта показу: головний цінник перераховано, під ним справжня ціна мережі */
  money?: Money;
  /** Мережа (найдешевша) — зліва внизу */
  caption: string;
  /** Справа внизу (перекладене): "lowest of 7" */
  note?: string;
}

/** Каскад появи: перші `limit` карток по черзі, решта (поза екраном) — без руху (docs/07-motion.md §4.2) */
export const cascade = (i: number, { limit = 4, stagger = 30, y = 12 } = {}) =>
  i >= 0 && i < limit
    ? { className: 'appear', style: { '--i': i, '--stagger': `${stagger}ms`, '--appear-y': `${y}px` } as CSSProperties }
    : undefined;

const discountOf = ({ price, oldPrice }: ProductCardData) => (price !== null && oldPrice ? Math.round((1 - price / oldPrice) * 100) : 0);

function Price({ card, size }: { card: ProductCardData; size: string }) {
  const { price, oldPrice, currency, money } = card;
  if (price === null) return null;
  const shown = formatShown(price, currency, money);
  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
      {card.from && <span className="text-body-sm text-fg-muted">{card.from}</span>}
      <span className={`whitespace-nowrap font-bold ${size}`}>{shown.text}</span>
      {discountOf(card) > 0 && (
        <span className="whitespace-nowrap text-body-sm text-fg-muted line-through">{formatShown(oldPrice!, currency, money).text.replace('≈ ', '')}</span>
      )}
      {shown.original && <span className="basis-full text-caption text-fg-muted">{shown.original}</span>}
    </span>
  );
}

/** Картка товару: квадратне фото зі знижкою, ціна ("from" — якщо є дорожчі), назва, мережа й "найнижча з N" */
export function ProductCard({ card, motion }: { card: ProductCardData; motion?: ReturnType<typeof cascade> }) {
  const discount = discountOf(card);
  return (
    <Link href={card.href} style={motion?.style} className={`press-card group flex flex-col gap-1.5 ${motion?.className ?? ''}`}>
      <div className="relative w-full">
        <ProductImage src={card.imageUrl} fallbacks={card.images} className="aspect-square w-full" />
        {discount > 0 && <span className="absolute top-2 left-2 bg-fg px-1.5 py-0.5 text-body-sm font-bold text-white tabular-nums">−{discount}%</span>}
      </div>
      <Price card={card} size="text-title-sm" />
      <span className="line-clamp-2 text-body-sm group-hover:text-brand">{card.name}</span>
      {(card.caption || card.note) && (
        <span className="truncate text-body-sm text-fg-muted tabular-nums">{[card.caption, card.note].filter(Boolean).join('\u2002')}</span>
      )}
      <LinkPending />
    </Link>
  );
}

/** Рядок товару: щільний каталог — більше товарів на екран */
export function ProductRow({ card, motion }: { card: ProductCardData; motion?: ReturnType<typeof cascade> }) {
  const discount = discountOf(card);
  return (
    <Link href={card.href} style={motion?.style} className={`press-card flex gap-3 border-b border-line py-3 ${motion?.className ?? ''}`}>
      <div className="relative shrink-0">
        <ProductImage src={card.imageUrl} fallbacks={card.images} className="size-18" />
        {discount > 0 && <span className="absolute top-0 left-0 bg-fg px-1 text-caption font-bold text-white tabular-nums">−{discount}%</span>}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="line-clamp-2 text-body">{card.name}</div>
        <Price card={card} size="text-title-sm" />
        {(card.caption || card.note) && (
          <div className="truncate text-body-sm text-fg-muted tabular-nums">{[card.caption, card.note].filter(Boolean).join('\u2002')}</div>
        )}
      </div>
      <LinkPending />
    </Link>
  );
}

export const listingCard = (l: ListingSummaryDto, money?: Money): ProductCardData => ({
  id: l.id,
  href: l.productId ? `/products/${l.productId}` : (l.url ?? '#'),
  imageUrl: l.imageUrl,
  name: l.name,
  price: l.currentPrice,
  oldPrice: l.regularPrice,
  currency: l.currency,
  money,
  caption: l.chainName,
});

// Ціни в кількох валютах (UA, DE) — у картці лише перша, решта на сторінці товару
export const productCard = (p: ProductSummaryDto, t: T, money?: Money): ProductCardData => {
  return {
    id: p.id,
    href: `/products/${p.id}`,
    imageUrl: p.imageUrl,
    images: p.images,
    name: splitProductName(p.name, p.brand).title,
    price: p.prices[0]?.min ?? null,
    oldPrice: p.prices[0]?.minRegular,
    from: (p.prices[0]?.max ?? 0) > (p.prices[0]?.min ?? 0) ? t('card.from') : undefined,
    currency: p.prices[0]?.currency ?? 'UAH',
    money,
    caption: p.prices[0]?.minChain ?? '',
    note: p.chainsCount > 1 ? t('card.lowestOf', { count: p.chainsCount }) : undefined,
  };
};
