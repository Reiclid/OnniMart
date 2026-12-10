import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCategories, getProducts } from '@/api/generated/catalog/catalog';
import { getRecommendations } from '@/api/generated/me/me';
import { getChains, getListings } from '@/api/generated/monitoring/monitoring';
import { ConsentBanner } from '@/components/ConsentBanner';
import { CategoryStrip } from '@/components/CategoryStrip';
import { cascade, listingCard, ProductCard, productCard } from '@/components/ProductCard';
import { ProductMasonry } from '@/components/ProductMasonry';
import { currentCountry, currentMoney, currentUser, guestConsent, localized, recentlyViewed } from '@/lib/session';
import { INTERESTS_COOKIE, ONBOARDED_COOKIE, parseInterests, type Country } from '@/lib/country';
import { Prefs } from '@/components/Prefs';
import { RollingCube } from '@/components/scenes';
import { SearchField } from '@/components/SearchField';
import { ChevronRightIcon, ProductImage } from '@/components/ui';
import { INTL_LOCALE } from '@/i18n';
import { getI18n } from '@/i18n/server';
import { catalogHref } from '@/lib/catalog-filters';
import { formatShown, relativeTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

/** Стрічка, що гортається вбік на телефоні й стає сіткою від sm */
const carousel = '-mx-4 flex gap-3 overflow-x-auto px-4 [scrollbar-width:none] *:w-37.5 *:shrink-0 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-y-6 sm:px-0 sm:*:w-auto lg:grid-cols-6';

export default async function HomePage() {
  const [user, { t, locale }, country, jar] = await Promise.all([currentUser(), getI18n(), currentCountry(), cookies()]);
  // Перший візит гостя — спершу онбординг (Figma 14–16)
  if (!user && !jar.has(ONBOARDED_COOKIE)) redirect('/welcome');
  const [{ data: categories }, { data: deals }, picks, viewed, consent, money, chains] = await Promise.all([
    getCategories(),
    getListings({ promo: true, matched: true, pageSize: 12, country }),
    // Увійшов — з категорій його підписок; гість — популярне в кількох мережах, спершу обрані категорії
    user
      ? getRecommendations().then((r) => localized(r.data, country))
      : guestPicks(country, parseInterests(jar.get(INTERESTS_COOKIE)?.value)),
    // Історія — не головне: збій не ламає головну
    recentlyViewed(user).catch(() => []),
    user ? null : guestConsent(),
    currentMoney(country),
    // Рядок «оновлено» — теж не головне
    getChains({ status: ['ACTIVE'] }).then((x) => x.data.filter((c) => c.countryCode === country), () => []),
  ]);
  const updated = chains.map((c) => c.lastRun?.finishedAt ?? '').sort().at(-1);
  const strip = [
    { label: t('filters.allCategories'), href: catalogHref({}) },
    ...categories.filter((c) => c.productsCount > 0).map((c) => ({ label: c.name, href: catalogHref({ category: c.slug }) })),
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="space-y-3 md:space-y-4">
        {/* На десктопі логотип, вибір і пошук — у шапці */}
        <div className="flex items-center justify-between md:hidden">
          <Link href="/" className="heading text-title">OnniMart</Link>
          <Prefs />
        </div>
        <div className="md:hidden">
          <SearchField />
        </div>
        <CategoryStrip items={strip} current={0} />
        {updated && (
          <div className="flex items-center gap-2 bg-selected px-3 py-2 text-body-sm text-fg-muted tabular-nums">
            <RollingCube />
            {t('home.updated', {
              count: chains.length,
              when: ago(updated, INTL_LOCALE[locale]),
            })}
          </div>
        )}
      </div>

      <section className="space-y-3">
        <h1 className="sr-only">OnniMart</h1>
        <SectionHead title={t('home.hotDeals')} href="/products?onPromo=true" all={t('home.seeAll')} />
        {deals.items.length === 0 ? (
          <p className="text-body text-fg-muted">{t('home.noDeals')}</p>
        ) : (
          <div className={carousel}>
            {deals.items.map((listing, i) => (
              <ProductCard key={listing.id} card={listingCard(listing, money)} motion={cascade(i)} />
            ))}
          </div>
        )}
      </section>

      {picks.length > 0 && (
        <section className="space-y-3">
          <SectionHead title={t(user ? 'home.forYou' : 'home.popular')} href="/products" all={t('home.seeAll')} />
          {/* Каскад по рядках: рядок × 40 мс, лише перші 3 рядки */}
          <ProductMasonry items={picks.map((product, i) => ({ card: productCard(product, t, money), motion: cascade(Math.floor(i / 2), { limit: 3, stagger: 40 }) }))} />
        </section>
      )}

      {viewed.length > 0 && (
        <section className="space-y-1">
          <SectionHead title={t('viewed.title')} href="/profile/viewed" all={t('home.seeAll')} />
          <div className="gap-x-8 md:grid md:grid-cols-3">
            {viewed.slice(0, 6).map((p, i) => (
              <Link key={p.id} href={`/products/${p.id}`} className={`press-card flex items-center gap-3 border-b border-line py-2.5 ${i > 3 ? 'max-md:hidden' : ''}`}>
                <ProductImage src={p.imageUrl} fallbacks={p.images} className="size-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm">{p.name}</span>
                  {p.prices[0] && <span className="block text-body font-bold tabular-nums">{formatShown(p.prices[0].min, p.prices[0].currency, money).text}</span>}
                </span>
                <ChevronRightIcon width={16} className="text-icon-muted" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {!user && consent === null && <ConsentBanner />}
    </div>
  );
}

const ago = (iso: string, intl: string) => new Intl.RelativeTimeFormat(intl, { numeric: 'auto' }).format(...relativeTime(iso, Date.now()));

function SectionHead({ title, href, all }: { title: string; href: string; all: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="heading text-[19px] leading-6">{title}</h2>
      <Link href={href} className="flex shrink-0 items-center gap-0.5 text-body-sm font-semibold text-brand">
        {all}
        <ChevronRightIcon width={14} />
      </Link>
    </div>
  );
}

/** «Popular» гостя: по 4 з кожної обраної категорії, решта — популярне; без повторів */
async function guestPicks(country: Country, interests: string[]) {
  const lists = await Promise.all([
    ...interests.slice(0, 3).map((category) => getProducts({ multiChain: true, category, pageSize: 4, country })),
    getProducts({ multiChain: true, pageSize: 8, country }),
  ]);
  const seen = new Set<string>();
  const items = lists.flatMap((r) => r.data.items).filter((p) => !seen.has(p.id) && seen.add(p.id));
  return localized(items.slice(0, 12), country);
}
