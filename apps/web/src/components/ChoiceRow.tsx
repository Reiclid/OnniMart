'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { listStyles } from './ui';

/** Коло радіо; крапля всередині — одна на весь список (RadioDrop) */
export function RadioDot() {
  return <span aria-hidden data-dot className="size-4.5 shrink-0 rounded-full border-[1.5px] border-line-strong transition-colors duration-(--duration-slow) peer-checked:border-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />;
}

/** Квадрат галочки: штамп C2 */
export function StampCheck() {
  return (
    <span aria-hidden className="ck peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
      <svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="square">
        <path d="M4 10.5l4 4 8-9" />
      </svg>
    </span>
  );
}

/**
 * Список радіо R3: крапля одна й перетікає між колами — передній край тягнеться до нового кола, задній
 * наздоганяє. Стоїть на `[data-dot]` вибраного `input[type=radio]`; перший показ і зміна розміру — без руху.
 */
export function RadioDrop({ className = '', children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const place = (animate: boolean) => {
    const dot = box.current?.querySelector('input[type=radio]:checked ~ [data-dot]');
    const el = drop.current;
    if (!box.current || !el || !dot) return;
    const b = box.current.getBoundingClientRect();
    const d = dot.getBoundingClientRect();
    // top/left/bottom відлічуються від внутрішнього краю рамки, а getBoundingClientRect — від зовнішнього
    const top = d.top - b.top - box.current.clientTop + (d.height - 10) / 2;
    const down = top >= el.offsetTop;
    el.style.transition = animate ? `top .28s cubic-bezier(.4,0,.2,1) ${down ? '.12s' : '0s'}, bottom .28s cubic-bezier(.4,0,.2,1) ${down ? '0s' : '.12s'}` : 'none';
    el.style.left = `${d.left - b.left - box.current.clientLeft + (d.width - 10) / 2}px`;
    el.style.top = `${top}px`;
    el.style.bottom = `${box.current.clientHeight - top - 10}px`;
    el.style.opacity = '1';
  };
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => place(false));
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className={`relative ${className}`} onChange={() => place(true)}>
      <span ref={drop} aria-hidden className="pointer-events-none absolute z-1 m-0! w-2.5 rounded-full bg-brand opacity-0" />
      {children}
    </div>
  );
}

/**
 * Рядок вибору в налаштуваннях: радіо (у RadioDrop) або галочка ліворуч.
 * Зміна одразу надсилає свою форму — кнопки «Save» немає.
 */
export function ChoiceRow({
  type,
  name,
  value,
  defaultChecked,
  children,
}: {
  type: 'checkbox' | 'radio';
  name: string;
  value: string;
  defaultChecked: boolean;
  children: ReactNode;
}) {
  const [touched, setTouched] = useState(false);
  return (
    <label data-touched={touched || undefined} className={`${listStyles.row} ${listStyles.link} cursor-pointer has-checked:font-semibold ${type === 'radio' ? 'has-checked:bg-selected' : ''}`}>
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        onChange={(e) => {
          setTouched(true);
          e.currentTarget.form?.requestSubmit();
        }}
        className="peer sr-only"
      />
      {type === 'radio' ? <RadioDot /> : <StampCheck />}
      <span className="flex-1">{children}</span>
    </label>
  );
}
