import { cookies } from 'next/headers';
import { getCategories } from '@/api/generated/catalog/catalog';
import { getChains } from '@/api/generated/monitoring/monitoring';
import { CatalogFilters } from '@/components/CatalogFilters';
import { CategoryStrip } from '@/components/CategoryStrip';
import { ProductGrid } from '@/components/ProductGrid';
import { EmptySearchScene } from '@/components/scenes';
import { SearchField } from '@/components/SearchField';
import { EmptyState } from '@/components/ui';
import { getT } from '@/i18n/server';
import { catalogHref, parseCatalogFilters } from '@/lib/catalog-filters';
import { DENSE_COOKIE } from '@/lib/country';
import { PRODUCTS_PAGE_SIZE } from '@/lib/offers';
import { currentCountry, currentMoney, findProducts } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function SearchPage(props: PageProps<'/products'>) {
  const filters = parseCatalogFilters(await props.searchParams);
  const { q, chain, category, onPromo, multiChain } = filters;

  const [products, { data: chains }, { data: categories }, t, country] = await Promise.all([
    findProducts({ ...filters, page: 1, pageSize: PRODUCTS_PAGE_SIZE }),
    getChains({ status: ['ACTIVE'] }),
    getCategories(),
    getT(),
    currentCountry(),
  ]);
  const money = await currentMoney(country);
  const dense = (await cookies()).has(DENSE_COOKIE);
  const shown = categories.filter((c) => c.productsCount > 0);
  const strip = [
    { label: t('filters.allCategories'), href: catalogHref({ ...filters, category: undefined }) },
    ...shown.map((c) => ({ label: c.name, href: catalogHref({ ...filters, category: c.slug }) })),
  ];

  return (
    <div className="space-y-4">
      <h1 className="heading text-[26px] leading-8">{q ? t('catalog.resultsFor', { q }) : t('catalog.title')}</h1>
      <div className="md:hidden">
        <SearchField key={q} q={q} filters={filters} />
      </div>
      <CategoryStrip items={strip} current={shown.findIndex((c) => c.slug === category) + 1} />
      <CatalogFilters
        filters={filters}
        chains={chains.filter((c) => c.countryCode === country).map((c) => ({ value: c.slug, label: c.name }))}
      />
      {products.items.length === 0 ? (
        <EmptyState scene={<EmptySearchScene />}>{t('catalog.empty')}</EmptyState>
      ) : (
        <>
          <p className="text-body-sm text-fg-muted tabular-nums">{t('catalog.count', { count: products.total })}</p>
          {/* Новий запит або мережа — новий список з першої сторінки */}
          <ProductGrid key={`${q}|${chain}|${category}|${onPromo}|${multiChain}`} first={products.items} total={products.total} filters={filters} money={money} dense={dense} />
        </>
      )}
    </div>
  );
}
