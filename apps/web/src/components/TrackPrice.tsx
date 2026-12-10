'use client';

import { useRef, useState } from 'react';
import { useT } from '@/i18n/client';
import { RadioDot, RadioDrop } from './ChoiceRow';
import { ReelGroup } from './Reel';

/**
 * Коли сповістити: будь-яка знижка або ціна нижче порога. Поріг — на барабанах (docs/07-motion.md §4.4):
 * ліворуч гривні (до теперішньої ціни), праворуч копійки. Форму надсилає сторінка товару.
 */
export function TrackPrice({ price, symbol, currency }: { price: number; symbol: string; currency: string }) {
  const t = useT();
  // У єни чи форинта копійок немає
  const cents = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits !== 0;
  const below = useRef<HTMLInputElement>(null);
  const top = Math.max(1, Math.floor(price));
  // Початково — на 10 % нижче за теперішню ціну
  const [whole, setWhole] = useState(Math.floor(price * 0.9));
  const [part, setPart] = useState(cents ? Math.floor(((price * 0.9) % 1) * 100) : 0);
  // Справжній клік: радіо шле change, і крапля вибору переїжджає
  const pick = () => below.current?.checked || below.current?.click();

  return (
    <div className="group flex items-center justify-between gap-3">
      <input type="hidden" name="targetPrice" value={Math.max(0.01, whole + part / 100).toFixed(2)} />
      <RadioDrop className="min-w-0 space-y-3">
        <label className="flex cursor-pointer items-center gap-3 text-body">
          <input type="radio" name="mode" value="any" defaultChecked className="peer sr-only" />
          <RadioDot />
          <span>{t('product.anyDiscount')}</span>
        </label>
        <label className="flex cursor-pointer items-center gap-3 text-body">
          <input ref={below} type="radio" name="mode" value="below" className="peer sr-only" />
          <RadioDot />
          <span>{t('product.belowPrice')}</span>
        </label>
      </RadioDrop>
      <div className="shrink-0 transition-opacity group-has-[input[value=any]:checked]:opacity-40" onPointerDown={pick} onWheel={pick} onKeyDown={(e) => e.key !== 'Tab' && pick()}>
        <ReelGroup
          label={t('product.targetPrice')}
          row={28}
          rows={5}
          suffix={symbol}
          reels={[
            { label: t('product.targetWhole'), count: top + 1, item: (i) => String(i), value: Math.min(whole, top), onChange: setWhole, width: Math.max(44, 18 + 10 * String(top).length) },
            ...(cents ? [{ label: t('product.targetCents'), count: 100, item: (i: number) => String(i).padStart(2, '0'), value: part, onChange: setPart, width: 40 }] : []),
          ]}
        />
      </div>
    </div>
  );
}
