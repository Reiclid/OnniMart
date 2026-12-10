'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { frameLoop, HOVER_X, PRESS, reducedMotion, stepSpring, type Spring } from '@/lib/spring';

/** `note` — лише для читача екрана: що означає крапка біля ціни */
export type LensItem = { id: string; href: string; label: string; sub?: string; note?: string };

/** Передній край лінзи швидкий і майже без відскоку, задній — повільний і хиткий: у русі лінза тягнеться, як крапля */
const LEAD = { omega: 26, zeta: 0.68 };
const still = (x: number): Spring => ({ x, v: 0 });

/**
 * Вибір одного з кількох (фасування, смак, період; docs/07-motion.md §4.4): вибране — лінза в кольорі
 * акценту. Вона пливе до нового пункту на пружинах країв — одразу на дотик, ще до відповіді сервера, —
 * у русі витягується, стоншується й трохи збільшує текст під собою; під пальцем набухає.
 */
export function LensLinks({
  items,
  current,
  label,
  grid,
  small,
}: {
  items: LensItem[];
  /** id вибраного */
  current: string | undefined;
  label: string;
  /** Рівні колонки на всю ширину; без нього — за шириною назв */
  grid?: boolean;
  small?: boolean;
}) {
  const box = useRef<HTMLElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const st = useRef({ l: still(0), r: still(0), t: still(0), b: still(0), p: still(0), to: { l: 0, r: 0, t: 0, b: 0 }, press: 0, right: true, down: true });
  const loop = useRef<ReturnType<typeof frameLoop> | null>(null);
  // Натиснутий пункт — вибраний одразу; коли сервер відповів, вірить уже йому
  const [tapped, setTapped] = useState<{ id: string; from: string | undefined } | null>(null);
  const value = tapped?.from === current && tapped ? tapped.id : current;

  const paint = () => {
    const s = st.current;
    if (!lens.current || !strip.current || !box.current) return;
    const fast = (a: Spring, b: Spring) => Math.min(1, (Math.abs(a.v) + Math.abs(b.v)) / 2 / 1800);
    const [sx, sy] = [fast(s.l, s.r), fast(s.t, s.b)];
    const grow = s.p.x * 3;
    const left = s.l.x - grow;
    const width = Math.max(0, s.r.x - s.l.x) + grow * 2;
    const top = s.t.x;
    const height = Math.max(0, s.b.x - s.t.x);
    Object.assign(lens.current.style, {
      width: `${width}px`,
      height: `${height}px`,
      transform: `translate(${left}px, ${top}px) scale(${1 - 0.16 * sy}, ${1 - 0.16 * sx + grow / 40})`,
    });
    Object.assign(strip.current.style, {
      width: `${box.current.clientWidth}px`,
      left: `${-left}px`,
      top: `${-top}px`,
      transformOrigin: `${left + width / 2}px ${top + height / 2}px`,
      transform: `scale(${1 + 0.1 * Math.max(sx, sy) + 0.04 * s.p.x})`,
    });
    box.current.dataset.ready = '';
  };

  const measure = (snap: boolean) => {
    const el = box.current?.querySelector<HTMLElement>('a[aria-current]');
    if (!el) return;
    const s = st.current;
    const to = { l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth, t: el.offsetTop, b: el.offsetTop + el.offsetHeight };
    s.right = to.l >= s.to.l;
    s.down = to.t >= s.to.t;
    s.to = to;
    if (snap || reducedMotion()) {
      Object.assign(s, { l: still(to.l), r: still(to.r), t: still(to.t), b: still(to.b) });
      paint();
    } else loop.current?.start();
  };

  useLayoutEffect(() => {
    loop.current = frameLoop((dt) => {
      const s = st.current;
      const go = (spring: Spring, target: number, lead: boolean) => stepSpring(spring, target, lead ? LEAD.omega : HOVER_X.omega, lead ? LEAD.zeta : HOVER_X.zeta, dt);
      const moving = [go(s.l, s.to.l, !s.right), go(s.r, s.to.r, s.right), go(s.t, s.to.t, !s.down), go(s.b, s.to.b, s.down), stepSpring(s.p, s.press, PRESS.omega, PRESS.zeta, dt)];
      paint();
      return moving.some(Boolean);
    });
    measure(true);
    const observer = new ResizeObserver(() => measure(true));
    if (box.current) observer.observe(box.current);
    return () => {
      observer.disconnect();
      loop.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- вимір лише на монтуванні; зміну value веде ефект нижче
  }, []);

  useEffect(() => measure(false), [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const press = (on: boolean) => {
    if (reducedMotion()) return;
    st.current.press = on ? 1 : 0;
    loop.current?.start();
  };

  const layout = grid ? 'grid grid-cols-[repeat(auto-fit,minmax(5.1rem,1fr))]' : 'flex flex-wrap';
  const cell = `flex min-w-0 flex-col items-center justify-center text-center ${small ? 'px-2.5 py-1.5 text-[12px]' : `py-2 text-[13px] ${grid ? 'min-h-12 px-1' : 'px-3'}`}`;
  const text = (it: LensItem, inverted: boolean) => (
    <>
      <span className={`font-medium ${grid ? 'whitespace-nowrap' : ''}`}>{it.label}</span>
      {it.sub && <span className={`text-caption whitespace-nowrap tabular-nums ${inverted ? 'opacity-70' : 'text-fg-muted in-aria-[current]:text-inherit'}`}>{it.sub}</span>}
    </>
  );

  return (
    <nav
      ref={box}
      aria-label={label}
      className={`relative w-fit max-w-full border border-line-medium bg-surface select-none ${layout} ${grid ? 'w-full' : ''}`}
      onPointerDown={() => press(true)}
      onPointerUp={() => press(false)}
      onPointerLeave={() => press(false)}
      onPointerCancel={() => press(false)}
    >
      {items.map((it) => (
        <Link
          key={it.id}
          href={it.href}
          // replace — перемикач на тій самій глибині: «Назад» веде туди, звідки прийшли, а не на попередній вибір
          replace
          scroll={false}
          draggable={false}
          aria-current={it.id === value ? 'true' : undefined}
          onClick={() => setTapped({ id: it.id, from: current })}
          // До гідратації заливка — у самого пункту, потім її бере лінза
          className={`${cell} ${it.id === value ? 'bg-brand text-white [[data-ready]_&]:bg-transparent [[data-ready]_&]:text-fg' : ''}`}
        >
          {text(it, false)}
          {it.note && <span className="sr-only">{it.note}</span>}
        </Link>
      ))}
      <div ref={lens} aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-hidden bg-brand text-white" style={{ width: 0 }}>
        <div ref={strip} className={`absolute ${layout}`}>
          {items.map((it) => (
            <span key={it.id} className={cell}>
              {text(it, true)}
            </span>
          ))}
        </div>
      </div>
    </nav>
  );
}
