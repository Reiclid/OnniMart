'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '@/i18n/client';
import type { MessageKey } from '@/i18n';
import { parseCatalogFilters } from '@/lib/catalog-filters';
import { reducedMotion } from '@/lib/spring';
import { Glyph, type IconName } from './Glyph';
import { SearchField } from './SearchField';
import { arrive, leave, LEAVE_MS, prepare, type TabMove } from './TabDepth';

const TABS: { href: string; label: MessageKey; icon: IconName }[] = [
  { href: '/', label: 'nav.home', icon: 'home' },
  { href: '/products', label: 'nav.catalog', icon: 'catalog' },
  { href: '/alerts', label: 'nav.alerts', icon: 'bell' },
  { href: '/profile', label: 'nav.profile', icon: 'user' },
];

/** Активна вкладка: Home — лише "/", решта — разом із вкладеними сторінками */
const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`) || (href === '/profile' && /^\/(settings|login)(\/|$)/.test(pathname));

/** Поле пошуку сторінки (головна, каталог); у шапці на десктопі — не рахується */
const PAGE_SEARCH = 'main form[role="search"]';

/**
 * Пошук сховався: поле сторінки прокручене вгору за екран, а на сторінках без поля —
 * прокрутили вниз. Тоді в таб-барі з'являється кнопка пошуку.
 */
function useSearchHidden(pathname: string) {
  const [hidden, setHidden] = useState(false);
  const query = useSearchParams().toString();
  useEffect(() => {
    // Поле шукаємо щоразу: після пошуку сторінка малює нове, а старого вже немає
    const check = () => {
      const field = document.querySelector(PAGE_SEARCH)?.parentElement;
      // Угорі сторінки поле видно завжди: під час переходу 4а його блок ще летить, і координатам віри нема
      setHidden(window.scrollY > (field ? 0 : 160) && (!field || field.getBoundingClientRect().bottom < 0));
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [pathname, query]);
  return hidden;
}

const item =
  'press flex min-w-0 flex-col items-center gap-0.5 pt-2 pb-1.5 text-caption transition-colors duration-(--duration-base) [--press-scale:0.94]';

/**
 * Нижня навігація на телефоні: панель на всю ширину, іконка й підпис. Вкладка стає активною одразу на
 * дотик, ще до відповіді сервера, і підстрибує (T1); сторінка змінюється переходом 4а (TabDepth). Коли
 * поле пошуку сховалось, посередині розсувається кнопка пошуку.
 */
export function TabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  const searchHidden = useSearchHidden(pathname);
  // Натиснута вкладка й сторінка, з якої натиснули: щойно адреса змінилась, вірить уже їй
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null);
  /** Перехід 4а, що почався дотиком до вкладки */
  const move = useRef<{ d: TabMove; timer: ReturnType<typeof setTimeout> } | null>(null);
  const index = TABS.findIndex(({ href }) => (tapped?.from === pathname ? tapped.href === href : isActive(pathname, href)));

  useLayoutEffect(() => {
    if (!move.current) return;
    clearTimeout(move.current.timer);
    const { d } = move.current;
    move.current = null;
    arrive(d);
  }, [pathname]);

  function openSearch() {
    const input = document.querySelector<HTMLInputElement>(`${PAGE_SEARCH} input[name="q"]`);
    if (!input) return router.push('/products');
    // Фокус одразу в обробнику дотику — інакше iOS не покаже клавіатуру
    input.focus({ preventScroll: true });
  }

  const tab = ({ href, label, icon }: (typeof TABS)[number], i: number) => {
    const active = i === index;
    return (
      <Link
        key={href}
        href={href}
        // Повністю наперед: дотик перемикає одразу, без очікування сервера (staleTimes у next.config.ts)
        prefetch
        aria-current={active ? 'page' : undefined}
        onPointerDown={() => {
          if (href !== pathname && !reducedMotion()) prepare();
        }}
        onClick={(e) => {
          if (href === pathname || e.ctrlKey || e.metaKey || e.shiftKey) return;
          setTapped({ href, from: pathname });
          if (reducedMotion()) return;
          e.preventDefault();
          clearTimeout(move.current?.timer);
          // Та сама вкладка з вкладеної сторінки — назад
          const d = i > TABS.findIndex((x) => isActive(pathname, x.href)) ? 1 : -1;
          leave(d);
          move.current = { d, timer: setTimeout(() => router.push(href), LEAVE_MS) };
        }}
        className={`${item} flex-1 ${active ? 'font-semibold text-brand' : 'text-fg-muted'} ${active && tapped?.href === href ? 'tab-jump' : ''}`}
      >
        <span className="tab-icon grid h-7 place-items-center">
          <Glyph name={icon} size={22} live />
        </span>
        <span className="tab-label max-w-full truncate px-1">{t(label)}</span>
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line-medium bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {TABS.slice(0, 2).map((x, i) => tab(x, i))}
        <div
          inert={!searchHidden}
          className={`flex min-w-0 basis-0 justify-center overflow-hidden transition-[flex-grow,opacity] duration-(--duration-spring-snappy) ease-spring-snappy ${
            searchHidden ? 'grow opacity-100' : 'grow-0 opacity-0'
          }`}
        >
          <button type="button" onClick={openSearch} className={`${item} w-full text-fg-muted`}>
            <span className="grid h-7 place-items-center">
              <Glyph name="search" size={22} live />
            </span>
            <span className="max-w-full truncate px-1">{t('nav.search')}</span>
          </button>
        </div>
        {TABS.slice(2).map((x, i) => tab(x, i + 2))}
      </nav>
    </>
  );
}

const LINKS: { href: string; label: MessageKey }[] = [
  { href: '/products', label: 'nav.catalog' },
  { href: '/alerts', label: 'nav.alerts' },
  { href: '/scan', label: 'nav.scan' },
];

/** Посилання верхньої навігації на десктопі (Figma: Navigation) */
export function NavLinks() {
  const pathname = usePathname();
  const t = useT();
  return LINKS.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(pathname, href) ? 'page' : undefined}
      className={`text-body-sm ${isActive(pathname, href) ? 'font-semibold text-brand' : 'text-fg hover:text-brand'}`}
    >
      {t(label)}
    </Link>
  ));
}

/** Пошук у шапці: показує поточний запит каталогу */
export function HeaderSearch() {
  const params = useSearchParams();
  const filters = parseCatalogFilters(Object.fromEntries(params));
  return <SearchField key={filters.q} q={filters.q} filters={filters} />;
}
