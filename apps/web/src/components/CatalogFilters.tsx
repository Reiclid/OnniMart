'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { useT } from '@/i18n/client';
import { catalogHref, type CatalogFilters as Filters } from '@/lib/catalog-filters';
import { CheckIcon, ChevronDownIcon } from './ui';

type Option = { value: string; label: string };

const pill = (selected: boolean) =>
  `press flex shrink-0 items-center gap-1.5 border px-2.5 py-2 text-body-sm [--press-scale:0.96] ${
    selected ? 'border-brand bg-selected font-semibold text-brand' : 'border-line-medium bg-surface text-fg hover:border-line-strong'
  }`;

/**
 * Фільтри каталогу одним рядком (категорія — окремо, у CategoryStrip): мережа відкриває список (на телефоні —
 * шторка знизу, на десктопі — під кнопкою), "Акції" і "У 2+ мережах" — перемикачі. Пошуковий запит зберігається.
 */
export function CatalogFilters({ filters, chains }: { filters: Filters; chains: Option[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const title = t('filters.chains');

  return (
    <div className="relative">
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none]">
        <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={pill(!!filters.chain)}>
          <span className="max-w-40 truncate">{chains.find((o) => o.value === filters.chain)?.label ?? title}</span>
          <ChevronDownIcon width={14} className={`transition-[rotate] duration-(--duration-fast) ${open ? 'rotate-180' : ''}`} />
        </button>
        {([['onPromo', t('filters.onPromo')], ['multiChain', t('filters.multiChain')]] as const).map(([param, name]) => (
          <Link
            key={param}
            href={catalogHref({ ...filters, [param]: !filters[param] })}
            scroll={false}
            aria-pressed={!!filters[param]}
            className={pill(!!filters[param])}
          >
            {filters[param] && <CheckIcon width={14} />}
            {name}
          </Link>
        ))}
        {(filters.category || filters.chain || filters.onPromo || filters.multiChain) && (
          <Link href={catalogHref({ q: filters.q })} scroll={false} className="shrink-0 px-1 text-body-sm text-fg-muted hover:text-fg">
            {t('filters.clear')}
          </Link>
        )}
      </div>

      {open && (
        <>
          <button type="button" aria-label={t('filters.close')} onClick={() => setOpen(false)} className="fixed inset-0 z-30 cursor-default bg-fg/30 md:bg-transparent" />
          <div
            role="dialog"
            aria-label={title}
            style={{ '--appear-y': '24px' } as CSSProperties}
            className="appear fixed inset-x-0 bottom-0 z-40 max-h-[70vh] overflow-y-auto bg-surface pb-[env(safe-area-inset-bottom)] shadow-floating md:absolute md:inset-x-auto md:top-full md:bottom-auto md:mt-2 md:max-h-96 md:w-80 md:border md:border-brand"
          >
            <div className="sticky top-0 flex items-center justify-between bg-surface px-4 pt-4 pb-2 md:hidden">
              <span className="heading text-title-sm">{title}</span>
              <button type="button" onClick={() => setOpen(false)} className="text-body-sm font-semibold text-brand">
                {t('filters.close')}
              </button>
            </div>
            <ul className="py-1">
              {[{ value: '', label: t('filters.allChains') }, ...chains].map((option) => {
                const selected = (filters.chain ?? '') === option.value;
                return (
                  <li key={option.value}>
                    <Link
                      href={catalogHref({ ...filters, chain: option.value || undefined })}
                      scroll={false}
                      onClick={() => setOpen(false)}
                      aria-current={selected ? 'true' : undefined}
                      className={`flex items-center gap-3 px-4 py-3 text-body hover:bg-selected ${selected ? 'font-semibold text-brand' : ''}`}
                    >
                      <span className="flex-1 truncate">{option.label}</span>
                      {selected && <CheckIcon width={18} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
