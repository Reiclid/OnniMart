import { getFavouriteIds, getSubscriptions, getViews } from '@/api/generated/me/me';
import { Glyph } from '@/components/Glyph';
import { listStyles as s, RowLink } from '@/components/ui';
import { INTL_LOCALE } from '@/i18n';
import { getI18n } from '@/i18n/server';
import { countryList } from '@/lib/country';
import { currencySymbol } from '@/lib/format';
import { currentCountry, currentCurrency, requireUser } from '@/lib/session';
import { signOut } from '../actions';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await requireUser('/profile');
  const [{ data: subscriptions }, favourites, viewed, { t, locale }, country] = await Promise.all([
    getSubscriptions(),
    getFavouriteIds().then((r) => r.data.productIds.length).catch(() => 0),
    getViews().then((r) => r.data.length).catch(() => 0),
    getI18n(),
    currentCountry(),
  ]);
  const countryName = countryList(INTL_LOCALE[locale]).find((c) => c.code === country)?.name;
  const { currency } = await currentCurrency(country);
  const active = subscriptions.filter((x) => x.isActive).length;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="heading text-[26px] leading-8">{t('profile.title')}</h1>
      <div className={`${s.card} flex items-center gap-3 p-3`}>
        <span className="grid size-11 place-items-center bg-brand text-title-sm font-bold text-white" aria-hidden>
          {(user.name ?? user.email).charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          {user.name && <div className="text-body font-semibold">{user.name}</div>}
          <div className="truncate text-body-sm text-fg-muted">{user.email}</div>
        </div>
      </div>

      <nav className={s.card}>
        <RowLink href="/alerts" icon="bell" label={t('profile.priceAlerts')} value={t('profile.active', { count: active })} />
        <RowLink href="/profile/favourites" icon="heart" label={t('favourites.title')} value={t('favourites.items', { count: favourites })} />
        <RowLink href="/profile/viewed" icon="clock" label={t('viewed.title')} value={t('viewed.items', { count: viewed })} />
      </nav>

      <nav className={s.card}>
        <RowLink href="/settings/country" icon="flag" label={t('profile.countryCurrency')} value={`${countryName} · ${currencySymbol(currency)}`} />
        <RowLink href="/settings" icon="sliders" label={t('profile.settings')} />
      </nav>

      <form action={signOut} className={s.card}>
        <button type="submit" className={`${s.row} ${s.link} font-semibold text-danger`}>
          <Glyph name="logout" size={20} live />
          {t('profile.signOut')}
        </button>
      </form>
    </div>
  );
}
