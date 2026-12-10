'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Glyph, type IconName } from './Glyph';

export type GrowOption = { value: string; label: string; short: string };

/**
 * Вибір у шапці (країна, валюта): список «виростає» з кнопки (docs/07-motion.md §4.1), нове значення на
 * кнопці котиться вгору. Кожен рядок надсилає форму — вибір зберігається одразу.
 */
export function GrowSelect({
  icon,
  title,
  name,
  value,
  options,
  action,
  more,
}: {
  icon: IconName;
  title: string;
  name: string;
  value: string;
  options: GrowOption[];
  action: (form: FormData) => Promise<void>;
  /** Посилання під списком: решта варіантів */
  more?: { href: string; label: string };
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const short = options.find((o) => o.value === value)?.short ?? value;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${title}: ${short}`}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-9 items-center gap-1.5 border bg-surface px-2 text-body-sm transition-colors ${open ? 'border-brand' : 'border-line-medium'}`}
      >
        <Glyph name={icon} size={16} live />
        <span className="min-w-[1.4em] overflow-hidden text-center">
          <span key={short} className="roll-in">{short}</span>
        </span>
        <Glyph name="down" size={12} live className={`transition-[rotate] duration-(--duration-base) ${open ? 'rotate-180' : ''}`} />
      </button>
      <form
        action={action}
        data-open={open || undefined}
        className="grow-menu absolute top-[calc(100%+6px)] right-0 z-30 w-58 border border-brand bg-surface shadow-floating"
      >
        <div className="px-3.5 pt-2.5 pb-1 text-caption font-semibold uppercase text-fg-muted">{title}</div>
        <ul>
          {options.map((o, i) => (
            <li key={o.value} style={{ '--i': i } as CSSProperties}>
              <button
                type="submit"
                name={name}
                value={o.value}
                aria-pressed={o.value === value}
                onClick={() => setOpen(false)}
                className={`flex h-11 w-full items-center gap-3 px-3.5 text-left text-body hover:bg-selected ${o.value === value ? 'font-semibold text-brand' : ''}`}
              >
                <span className="w-7 text-center">{o.short}</span>
                <span className="flex-1 truncate first-letter:uppercase">{o.label}</span>
                {o.value === value && <Glyph name="check" size={18} />}
              </button>
            </li>
          ))}
          {more && (
            <li style={{ '--i': options.length } as CSSProperties} className="border-t border-line">
              <Link href={more.href} onClick={() => setOpen(false)} className="flex h-11 items-center px-3.5 text-body text-fg-muted hover:bg-selected">
                <span className="flex-1">{more.label}</span>
                <Glyph name="next" size={16} />
              </Link>
            </li>
          )}
        </ul>
      </form>
    </div>
  );
}
