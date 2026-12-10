import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ApiError } from '@/api/custom-fetch';
import { getPriceHistory, getProduct, getSimilarProducts } from '@/api/generated/catalog/catalog';
import { getFavouriteIds } from '@/api/generated/me/me';
import { productCard } from '@/components/ProductCard';
import { ProductMasonry } from '@/components/ProductMasonry';
import { BackButton } from '@/components/BackButton';
import { ChainPriceRow } from '@/components/ChainPriceRow';
import { LensLinks } from '@/components/LensLinks';
import { PriceChart } from '@/components/PriceChart';
import { ProductGallery } from '@/components/ProductGallery';
import { RecordView } from '@/components/RecordView';
import { RollingNumber } from '@/components/RollingNumber';
import { Glyph, type IconName } from '@/components/Glyph';
import { TrackPrice } from '@/components/TrackPrice';
import { buttonStyles } from '@/components/ui';
import { currencySymbol, formatMoney, formatShown, formatUnitPrice, lineChipLabel, splitProductName } from '@/lib/format';
import { productView } from '@/lib/offers';
import { getI18n } from '@/i18n/server';
import { INTL_LOCALE } from '@/i18n';
import { COUNTRIES, shownPrice } from '@/lib/country';
import { currentCountry, currentMoney, currentUser } from '@/lib/session';
import { toggleFavourite, trackPrice } from '../../actions';

export const dynamic = 'force-dynamic';

const WINDOWS = [
  ['30', 'priceHistory.window.30'],
  ['90', 'priceHistory.window.90'],
  ['365', 'priceHistory.window.365'],
] as const;

export default async function ProductPage(props: PageProps<'/products/[id]'>) {
  const [{ id }, params] = await Promise.all([props.params, props.searchParams]);
  const [{ data: product }, { data: similar }] = await Promise.all([
    getProduct(id).catch((error: Error) => {
      if (error instanceof ApiError && error.status === 404) notFound();
      throw error;
    }),
    // Аналоги — не головне: збій не ламає сторінку товару
    getSimilarProducts(id).catch(() => ({ data: [] })),
  ]);
  const v = typeof params.v === 'string' ? params.v : undefined;
  const country = await currentCountry();
  const home = COUNTRIES[country].currency;
  const { offers, cheapest, sizes, updatedAt, variant } = productView(product, v, home);
  const bestSize = sizes.find((x) => x.best);
  const flavours = product.line?.products ?? [];
  // Валюта показу: головні цінники перераховано, під ними справжня ціна мережі (у БД — рідна валюта)
  const [user, { t, locale }, money] = await Promise.all([currentUser(), getI18n(), currentMoney(country)]);
  const hero = cheapest?.currentPrice != null ? formatShown(cheapest.currentPrice, cheapest.currency, money) : null;
  // Поріг «Below a price» — у валюті показу, як і головний цінник
  const target = cheapest?.currentPrice != null ? shownPrice(cheapest.currentPrice, cheapest.currency, money) : null;
  // Історія цін (PRD-02) — у рідній валюті найдешевшої мережі: минулі ціни за сьогоднішнім курсом вводили б в оману
  const days = params.days === '90' || params.days === '365' ? params.days : '30';
  const history =
    variant && cheapest
      ? await getPriceHistory(product.id, { variantId: variant.id, days: Number(days) as 30 | 90 | 365 }).then((r) => r.data, () => null)
      : null;
  const stats = history?.stats.find((s) => s.currency === cheapest?.currency);
  const series = history?.series.filter((s) => s.currency === cheapest?.currency) ?? [];
  // Серце не головне: збій API лишає його порожнім
  const favourite = user ? await getFavouriteIds().then((r) => r.data.productIds.includes(product.id), () => false) : false;
  const { kind, title } = splitProductName(product.name, product.brand);
  const heart = 'press grid size-11 place-items-center border border-line-medium bg-surface';
  // Решта мереж у тій самій валюті: «ще в 4 мережах — до 62,90 ₴»
  const others = offers.filter((o) => o.currency === cheapest?.currency && o.currentPrice !== null).slice(1);
  const dearest = others.length > 0 ? Math.max(...others.map((o) => o.currentPrice!)) : null;

  return (
    <div className="space-y-8 max-md:-mt-4">
      <RecordView productId={product.id} />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-12">
        <div className="relative max-md:-mx-4 md:sticky md:top-6 md:self-start">
          {/* Обране фасування — лише його фото (PRD-34), без вибору — фото всіх мереж (PRD-33) */}
          <ProductGallery images={v && variant?.images.length ? variant.images : product.images} fallback={product.images} />
          {/* На десктопі шлях назад — хлібні крихти (Figma: 06 Товар — десктоп) */}
          <BackButton fallback="/products" label={t('nav.back')} className="absolute top-3 left-4 md:hidden" />
          <div className="absolute top-3 right-4 md:right-0">
            {user ? (
              <form action={toggleFavourite}>
                <input type="hidden" name="productId" value={product.id} />
                <input type="hidden" name="on" value={String(!favourite)} />
                <button type="submit" aria-pressed={favourite} aria-label={t(favourite ? 'favourites.remove' : 'favourites.add')} className={heart}>
                  <Glyph name={favourite ? 'heartOn' : 'heart'} size={22} live />
                </button>
              </form>
            ) : (
              <Link href={`/login?next=/products/${product.id}`} aria-label={t('favourites.add')} className={heart}>
                <Glyph name="heart" size={22} live />
              </Link>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {product.category && (
            <nav aria-label={t('product.breadcrumb')} className="text-body-sm text-fg-muted">
              <Link href="/products" className="hover:text-fg">{t('nav.catalog')}</Link>
              {' / '}
              <Link href={`/products?category=${product.category.slug}`} className="hover:text-fg">{product.category.name}</Link>
            </nav>
          )}
          <div className="space-y-1">
            {/* Бренд уже в заголовку — окремо над ним не показуємо */}
            {!kind && product.brand && <div className="text-body-sm font-semibold uppercase text-fg-muted">{product.brand}</div>}
            <h1 className="heading text-title md:text-display">{title}</h1>
          </div>

          {cheapest && hero && (
            <div>
              <div className="text-body-sm text-fg-muted">{t('product.lowestPrice', { chain: cheapest.chainName })}</div>
              <RollingNumber value={hero.text} className="text-[32px] leading-10 font-bold md:text-[40px] md:leading-12" />
              {/* Ціна за одиницю — у тій самій валюті; порожній рядок не зникає, щоб блок не стрибав */}
              <div className="text-body-sm text-fg-muted">
                <RollingNumber value={formatUnitPrice(cheapest, money) || ' '} />
              </div>
              {hero.original && <div className="text-body-sm text-fg-muted tabular-nums">{t('chainRow.inStore', { price: hero.original })}</div>}
              {dearest !== null && (
                <div className="text-body-sm text-fg-muted tabular-nums">
                  {t('product.moreChains', { count: others.length, price: formatShown(dearest, cheapest.currency, money).text })}
                </div>
              )}
            </div>
          )}

          {sizes.length > 1 && (
            <section className="space-y-2">
              <h2 className="text-body-sm font-semibold text-fg-muted">
                {t('product.packSize')}
                {bestSize && <span className="ml-3 font-normal">{t('product.bestHint', { size: bestSize.label })}</span>}
              </h2>
              <LensLinks
                grid
                label={t('product.packSize')}
                current={variant?.id}
                items={sizes.map((x) => ({
                  id: x.id,
                  href: `?v=${x.id}`,
                  label: x.label,
                  sub: (x.unit && formatUnitPrice(x.unit)) || undefined,
                  note: x.best ? t('product.best') : undefined,
                }))}
              />
            </section>
          )}

          {flavours.length > 1 && (
            <section className="space-y-2">
              <h2 className="text-body-sm font-semibold text-fg-muted">{t('product.flavour')}</h2>
              <LensLinks
                label={t('product.flavour')}
                current={product.id}
                items={flavours.map((p) => ({ id: p.id, href: `/products/${p.id}`, label: lineChipLabel(p, flavours) }))}
              />
            </section>
          )}

          <section className="space-y-2">
            <SectionTitle icon="store">{t('product.pricesInChains')}</SectionTitle>
            <div className="border-t border-line">
              {offers.map((offer) => (
                <ChainPriceRow key={offer.id} offer={offer} cheapest={offers.length > 1 && offer.id === cheapest?.id} money={money} />
              ))}
            </div>
            {updatedAt && (
              <p className="text-caption text-fg-muted">
                {t('product.pricesUpdated', {
                  date: new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(updatedAt)),
                })}
              </p>
            )}
          </section>

          {variant && cheapest?.currentPrice != null && (
            <section className="space-y-3 border border-line-strong p-4">
              <SectionTitle icon="bell">{t('product.trackPrice')}</SectionTitle>
              {user ? (
                <form action={trackPrice} className="space-y-3">
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="variantId" value={variant.id} />
                  <input type="hidden" name="currency" value={target?.currency} />
                  <TrackPrice
                    // Інше фасування — інша ціна: барабани заново
                    key={variant.id}
                    price={target?.value ?? cheapest.currentPrice}
                    symbol={currencySymbol(target?.currency ?? cheapest.currency)}
                    currency={target?.currency ?? cheapest.currency}
                  />
                  <button type="submit" className={`${buttonStyles.primary} w-full`}>{t('product.startTracking', { variant: variant.label })}</button>
                </form>
              ) : (
                <Link href={`/login?next=/products/${product.id}`} className={`${buttonStyles.secondary} w-full`}>
                  {t('product.signInToTrack')}
                </Link>
              )}
            </section>
          )}

          {stats && series.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle icon="chart">{t('priceHistory.title')}</SectionTitle>
                <LensLinks
                  small
                  label={t('priceHistory.title')}
                  current={days}
                  items={WINDOWS.map(([d, key]) => ({ id: d, href: `?${new URLSearchParams({ ...(variant && { v: variant.id }), days: d })}`, label: t(key) }))}
                />
              </div>
              <div className="flex flex-wrap gap-2 text-body-sm tabular-nums">
                {/* «Найнижча за N днів» — лише коли дешевше справді бувало і давно (не шум першого тижня) */}
                {stats.lowerSeen && stats.lowestForDays >= 7 && (
                  <span className="bg-selected px-2 py-1 font-semibold text-brand">{t('priceHistory.lowestFor', { count: stats.lowestForDays })}</span>
                )}
                <span className="bg-page px-2 py-1">{t('priceHistory.low30', { price: formatMoney(stats.low30, stats.currency) })}</span>
                {stats.spread > 0 && (
                  <span className="bg-page px-2 py-1">{t('priceHistory.spread', { percent: `${Math.round(stats.spread * 100)}%` })}</span>
                )}
              </div>
              <PriceChart series={series} highlight={cheapest?.id} locale={INTL_LOCALE[locale]} label={t('priceHistory.chart')} />
            </section>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t('product.similar')}</SectionTitle>
          <ProductMasonry items={similar.map((p) => ({ card: productCard(p, t, money) }))} />
        </section>
      )}
    </div>
  );
}

function SectionTitle({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <h2 className="heading flex items-center gap-2 text-title-sm">
      {icon && <Glyph name={icon} size={20} idle />}
      {children}
    </h2>
  );
}
