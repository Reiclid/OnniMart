'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { frameLoop, HOVER_X, PRESS, reducedMotion, stepSpring, type Spring } from '@/lib/spring';

/* ——— Вкладки з лінзою ——— */

export type LensItem = { label: string; sub?: string };

/** Передній край лінзи швидкий і майже без відскоку, задній — повільний і хиткий: у русі лінза тягнеться, як крапля */
const LEAD = { omega: 26, zeta: 0.68 };

/**
 * Перемикач, де вибране — чорна лінза. Вона пливе до нового пункту на двох пружинах (краї),
 * у русі витягується, стоншується й трохи збільшує текст під собою; під пальцем — набухає.
 */
export function LensTabs({ items, value, onChange, label, size = 'md', stretch }: { items: LensItem[]; value: number; onChange: (i: number) => void; label: string; size?: 'sm' | 'md'; stretch?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const st = useRef({ l: { x: 0, v: 0 } as Spring, r: { x: 0, v: 0 } as Spring, p: { x: 0, v: 0 } as Spring, tl: 0, tr: 0, press: 0, right: true });
  const loop = useRef<ReturnType<typeof frameLoop> | null>(null);

  const paint = () => {
    const s = st.current;
    if (!lens.current || !strip.current || !box.current) return;
    const speed = Math.min(1, (Math.abs(s.l.v) + Math.abs(s.r.v)) / 2 / 1800);
    const grow = s.p.x * 3;
    const left = s.l.x - grow;
    const w = Math.max(0, s.r.x - s.l.x) + grow * 2;
    const ls = lens.current.style;
    ls.width = `${w}px`;
    ls.transform = `translateX(${left}px) scaleY(${1 - 0.16 * speed + grow / 40})`;
    const ss = strip.current.style;
    ss.width = `${box.current.clientWidth}px`;
    ss.left = `${-left}px`;
    ss.transformOrigin = `${left + w / 2}px 50%`;
    ss.transform = `scale(${1 + 0.1 * speed + 0.04 * s.p.x})`;
  };

  const measure = (snap: boolean) => {
    const b = btns.current[value];
    if (!b) return;
    const s = st.current;
    s.right = b.offsetLeft >= s.tl;
    s.tl = b.offsetLeft;
    s.tr = b.offsetLeft + b.offsetWidth;
    if (snap || reducedMotion()) {
      s.l = { x: s.tl, v: 0 };
      s.r = { x: s.tr, v: 0 };
      paint();
    } else loop.current?.start();
  };

  useLayoutEffect(() => {
    loop.current = frameLoop((dt) => {
      const s = st.current;
      const [cl, cr] = s.right ? [HOVER_X, LEAD] : [LEAD, HOVER_X];
      const a = stepSpring(s.l, s.tl, cl.omega, cl.zeta, dt);
      const b = stepSpring(s.r, s.tr, cr.omega, cr.zeta, dt);
      const c = stepSpring(s.p, s.press, PRESS.omega, PRESS.zeta, dt);
      paint();
      return a || b || c;
    });
    measure(true);
    const ro = new ResizeObserver(() => measure(true));
    if (box.current) ro.observe(box.current);
    return () => {
      ro.disconnect();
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

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (value + step + items.length) % items.length;
    onChange(next);
    btns.current[next]?.focus();
  };

  const pad = size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]';
  const row = (inverted: boolean) =>
    items.map((it, i) => (
      <span key={it.label} className={`flex flex-col items-center justify-center ${pad} ${stretch ? 'flex-1' : ''}`}>
        <span className={`font-medium whitespace-nowrap ${inverted ? 'text-[var(--on-acc,#fff)]' : 'text-[#333]'}`}>{it.label}</span>
        {it.sub && <span className={`text-[11px] whitespace-nowrap tabular-nums ${inverted ? 'text-[var(--on-acc,#fff)] opacity-70' : 'text-[#8a8a8a]'}`}>{it.sub}</span>}
        <span className="sr-only">{i === value ? ' (вибрано)' : ''}</span>
      </span>
    ));

  return (
    <div
      ref={box}
      role="radiogroup"
      aria-label={label}
      data-no-pan
      className={`relative inline-flex border border-[#cfcfcf] bg-white select-none ${stretch ? 'w-full' : ''}`}
      onPointerDown={() => press(true)}
      onPointerUp={() => press(false)}
      onPointerLeave={() => press(false)}
      onPointerCancel={() => press(false)}
      onKeyDown={onKey}
    >
      {items.map((it, i) => (
        <button
          key={it.label}
          ref={(el) => {
            btns.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === value}
          tabIndex={i === value ? 0 : -1}
          onClick={() => onChange(i)}
          className={`flex flex-col items-center justify-center outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${pad} ${stretch ? 'flex-1' : ''}`}
        >
          <span className="font-medium whitespace-nowrap text-[#333]">{it.label}</span>
          {it.sub && <span className="text-[11px] whitespace-nowrap text-[#8a8a8a] tabular-nums">{it.sub}</span>}
        </button>
      ))}
      <div ref={lens} aria-hidden className="pointer-events-none absolute top-0 bottom-0 left-0 overflow-hidden bg-[var(--acc,#000)]" style={{ width: 0 }}>
        <div ref={strip} className="absolute top-0 bottom-0 flex">
          {row(true)}
        </div>
      </div>
    </div>
  );
}

/* ——— Лічильник ціни ——— */

const DIGIT = { omega: 15, zeta: 0.72 };

/**
 * Ціна, що прокручує кожну цифру на своїй пружині; праві цифри рушають першими. Невидимий текст
 * у потоці задає ширину й базову лінію, тож лічильник стоїть у рядку, як звичайний текст.
 */
export function Odometer({ text, className = '' }: { text: string; className?: string }) {
  const chars = [...text];
  return (
    <span className={`relative inline-block whitespace-pre tabular-nums ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="invisible">
        {text}
      </span>
      <span aria-hidden className="absolute inset-0 flex">
        {chars.map((c, i) => {
          const key = chars.length - i;
          return /\d/.test(c) ? <Digit key={`d${key}`} d={Number(c)} delay={(chars.length - 1 - i) * 0.035} /> : <span key={`c${key}`}>{c}</span>;
        })}
      </span>
    </span>
  );
}

/**
 * Поки цифра котиться — стрічка 0–9 на висоті рядка тексту; щойно стала — звичайна цифра без
 * transform, щоб не лишалось зсуву на частку пікселя.
 */
function Digit({ d, delay }: { d: number; delay: number }) {
  const strip = useRef<HTMLSpanElement>(null);
  const s = useRef<Spring>({ x: d, v: 0 });
  const [rolling, setRolling] = useState(false);
  // Що видно в спокої: стара цифра лишається, доки стрічка не докрутиться до нової
  const [shown, setShown] = useState(d);
  const paint = () => {
    if (strip.current) strip.current.style.transform = `translateY(${-s.current.x * 10}%)`;
  };
  useLayoutEffect(() => {
    if (rolling) paint();
  }, [rolling]);  
  useEffect(() => {
    if (s.current.x === d && s.current.v === 0) return;
    const reduced = reducedMotion();
    const l = frameLoop((dt) => {
      const moving = stepSpring(s.current, d, DIGIT.omega, DIGIT.zeta, dt);
      paint();
      if (!moving) {
        setShown(d);
        setRolling(false);
      }
      return moving;
    });
    const t = setTimeout(
      () => {
        if (reduced) {
          s.current = { x: d, v: 0 };
          setShown(d);
          return;
        }
        setRolling(true);
        l.start();
      },
      reduced ? 0 : delay * 1000,
    );
    return () => {
      clearTimeout(t);
      l.stop();
    };
  }, [d, delay]);  
  if (!rolling) return <span>{shown}</span>;
  return (
    <span className="relative overflow-hidden">
      <span className="invisible">{shown}</span>
      <span ref={strip} className="absolute inset-x-0 top-0 flex h-[1000%] flex-col items-center">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="flex-1">
            {i}
          </span>
        ))}
      </span>
    </span>
  );
}
