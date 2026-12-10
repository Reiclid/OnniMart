import Link from 'next/link';
import { Suspense } from 'react';
import { HeaderSearch, NavLinks, TabBar } from '@/components/Nav';
import { Prefs } from '@/components/Prefs';
import { BellIcon } from '@/components/ui';
import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/session';

/** Вітрина для покупців: шапка на десктопі, таб-бар на телефоні. Службова частина — /admin */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [user, t] = await Promise.all([currentUser(), getT()]);
  return (
    <>
      <header className="hidden border-b border-line-medium bg-surface md:block">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link href="/" className="heading text-title">
            OnniMart
          </Link>
          <NavLinks />
          <div className="flex flex-1 justify-center">
            <div className="w-full max-w-140">
              <Suspense>
                <HeaderSearch />
              </Suspense>
            </div>
          </div>
          <Prefs />
          <Link href="/alerts" aria-label={t('nav.alerts')} className="text-icon hover:text-brand">
            <BellIcon width={22} />
          </Link>
          {user ? (
            <Link href="/profile" aria-label={t('nav.profile')} className="grid size-9 place-items-center bg-brand text-body font-bold text-white">
              {(user.name ?? user.email).charAt(0).toUpperCase()}
            </Link>
          ) : (
            <Link href="/login" className="press bg-brand px-4 py-2 text-body-sm font-semibold text-white">
              {t('nav.signIn')}
            </Link>
          )}
        </nav>
      </header>
      {/* Знизу місце під таб-бар на телефоні */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28 md:pt-6 md:pb-10">{children}</main>
      <TabBar />
    </>
  );
}
