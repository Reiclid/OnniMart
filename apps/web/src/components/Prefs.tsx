import { setCountry, setCurrency } from '@/app/(shop)/actions';
import { INTL_LOCALE } from '@/i18n';
import { getI18n } from '@/i18n/server';
import { COUNTRIES, countryList, POPULAR_CURRENCIES } from '@/lib/country';
import { currencySymbol } from '@/lib/format';
import { currentCountry, currentCurrency } from '@/lib/session';
import { GrowSelect } from './GrowSelect';

/** Країна й валюта в шапці: швидкий вибір; повний — у налаштуваннях */
export async function Prefs() {
  const [{ t, locale }, country] = await Promise.all([getI18n(), currentCountry()]);
  const { currency, auto } = await currentCurrency(country);
  const intl = INTL_LOCALE[locale];
  const names = new Intl.DisplayNames([intl], { type: 'currency' });
  const home = COUNTRIES[country].currency;
  // Обрана рідкісна валюта — теж у списку, інакше кнопка показувала б те, чого в ньому нема
  const codes = [...new Set([...POPULAR_CURRENCIES, currency])];

  return (
    <div className="flex items-center gap-1.5">
      <GrowSelect
        icon="flag"
        title={t('countrySettings.country')}
        name="country"
        value={country}
        action={setCountry}
        options={countryList(intl).map(({ code, name }) => ({ value: code, label: name, short: code }))}
      />
      <GrowSelect
        icon="currency"
        title={t('countrySettings.currency')}
        name="currency"
        // «Автоматично» і валюта країни — той самий рядок: він скидає вибір
        value={auto || currency === home ? 'auto' : currency}
        action={setCurrency}
        options={codes.map((code) => ({ value: code === home ? 'auto' : code, label: names.of(code) ?? code, short: currencySymbol(code) }))}
        more={{ href: '/settings/currency', label: t('currencySettings.all') }}
      />
    </div>
  );
}
