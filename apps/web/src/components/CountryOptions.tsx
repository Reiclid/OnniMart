'use client';

import type { Country } from '@/lib/country';
import { RadioDot, RadioDrop } from './ChoiceRow';
import { listStyles } from './ui';

/** Вибір країни: радіо, назва, код. `submitOnChange` — у налаштуваннях вибір зберігається одразу. */
export function CountryOptions({
  countries,
  defaultCountry,
  submitOnChange,
}: {
  countries: { code: Country; name: string }[];
  defaultCountry: Country;
  submitOnChange?: boolean;
}) {
  return (
    <RadioDrop className={listStyles.card}>
      {countries.map(({ code, name }) => (
        <label key={code} className={`${listStyles.row} ${listStyles.link} min-h-15 cursor-pointer has-checked:bg-selected has-checked:font-semibold`}>
          <input
            type="radio"
            name="country"
            value={code}
            defaultChecked={code === defaultCountry}
            onChange={submitOnChange ? (e) => e.currentTarget.form?.requestSubmit() : undefined}
            className="peer sr-only"
          />
          <RadioDot />
          <span className="flex-1">{name}</span>
          <span className="text-body-sm font-normal text-fg-muted">{code}</span>
        </label>
      ))}
    </RadioDrop>
  );
}
