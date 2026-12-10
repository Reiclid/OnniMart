'use client';

import { useState, type ComponentProps } from 'react';

/**
 * Перемикач S3 (docs/07-motion.md §4.6): квадратний бігунок сплющується на ходу, акцент заливає рамку
 * слідом за ним. Рух — лише після дотику: `data-touched` не дає йому програтись під час завантаження.
 */
export function Toggle({ onChange, ...props }: Omit<ComponentProps<'input'>, 'type' | 'className'>) {
  const [touched, setTouched] = useState(false);
  return (
    <span className="sw" data-touched={touched || undefined}>
      <input
        {...props}
        type="checkbox"
        role="switch"
        onChange={(e) => {
          setTouched(true);
          onChange?.(e);
        }}
      />
      <span aria-hidden className="sw-box">
        <span className="sw-fill" />
        <span className="sw-thumb" />
      </span>
    </span>
  );
}

/** Перемикач у формі: зміна одразу надсилає її */
export function Switch({ name, defaultChecked, label }: { name: string; defaultChecked: boolean; label: string }) {
  return <Toggle name={name} defaultChecked={defaultChecked} aria-label={label} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
