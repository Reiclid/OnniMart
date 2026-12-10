import { Switch } from '@/components/Switch';
import { listStyles as s, PageHeader, RowLink } from '@/components/ui';
import { getT } from '@/i18n/server';
import { currentUser, guestConsent, recentlyViewed } from '@/lib/session';
import { clearHistory, setConsent } from '../../actions';

export const dynamic = 'force-dynamic';

/** Privacy & data (Figma 12): згода на рекомендації й історія переглядів; відкривається і гостю (з банера) */
export default async function PrivacyPage() {
  const [user, t] = await Promise.all([currentUser(), getT()]);
  const [consent, viewed] = await Promise.all([user ? null : guestConsent(), recentlyViewed(user).catch(() => [])]);
  const on = user ? user.telemetryConsent : !!consent && consent !== 'declined';

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <PageHeader back={user ? '/settings' : '/'} backLabel={t('nav.back')} title={t('privacy.title')} />

      <section className="space-y-2">
        <h2 className={s.heading}>{t('privacy.recommendations')}</h2>
        <form action={setConsent} className={s.card}>
          <label className={`${s.row} cursor-pointer`}>
            <span className="flex-1">{t('privacy.personalised')}</span>
            <Switch name="consent" defaultChecked={on} label={t('privacy.personalised')} />
          </label>
        </form>
        <p className={s.hint}>{t('privacy.personalisedHint')}</p>
      </section>

      <section className="space-y-2">
        <h2 className={s.heading}>{t('privacy.history')}</h2>
        <div className={s.card}>
          <RowLink href="/profile/viewed" label={t('viewed.title')} value={t('viewed.items', { count: viewed.length })} />
          {viewed.length > 0 && (
            <form action={clearHistory}>
              <button type="submit" className={`${s.row} ${s.link} text-danger`}>{t('privacy.clearHistory')}</button>
            </form>
          )}
        </div>
        <p className={s.hint}>{t('privacy.historyHint')}</p>
      </section>
    </div>
  );
}
