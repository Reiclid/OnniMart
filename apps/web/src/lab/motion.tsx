'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { frameLoop, HOVER_X, landing, PRESS, REEL, reducedMotion, reelRow, stepSpring, stretched, flickVelocity, wheelStep, type Spring, type WheelState } from './spring';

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
        <span className={`font-medium whitespace-nowrap ${inverted ? 'text-white' : 'text-[#333]'}`}>{it.label}</span>
        {it.sub && <span className={`text-[11px] whitespace-nowrap tabular-nums ${inverted ? 'text-[#cfcfcf]' : 'text-[#8a8a8a]'}`}>{it.sub}</span>}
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
      <div ref={lens} aria-hidden className="pointer-events-none absolute top-0 bottom-0 left-0 overflow-hidden bg-black" style={{ width: 0 }}>
        <div ref={strip} className="absolute top-0 bottom-0 flex">
          {row(true)}
        </div>
      </div>
    </div>
  );
}

/* ——— Барабан ——— */

export type ReelSpec = { items: string[]; value: number; onChange: (i: number) => void; label: string; width: number };

/** Кілька барабанів з однією смугою вибору поперек усіх */
export function ReelGroup({ reels, label, row = 32, rows = 7, suffix }: { reels: ReelSpec[]; label: string; row?: number; rows?: number; suffix?: string }) {
  const H = row * rows;
  return (
    <div role="group" aria-label={label} className="relative inline-flex items-stretch" style={{ height: H }}>
      <div aria-hidden className="absolute inset-x-0 bg-[#ececec]" style={{ top: (H - row) / 2, height: row }} />
      {reels.map((r, i) => (
        <Reel key={r.label} {...r} row={row} rows={rows} index={i} />
      ))}
      {suffix && (
        <span aria-hidden className="relative flex items-center pr-3 text-[15px] font-bold">
          {suffix}
        </span>
      )}
    </div>
  );
}

type Mode = 'idle' | 'drag' | 'glide' | 'spring';

function Reel({ items, value, onChange, label, width, row, rows, index }: ReelSpec & { row: number; rows: number; index: number }) {
  const el = useRef<HTMLDivElement>(null);
  const n = items.length;
  const R = REEL.radius * row;
  const H = row * rows;
  const [pos, setPos] = useState(value);
  const s = useRef<Spring>({ x: value, v: 0 });
  const m = useRef<{ mode: Mode; target: number; cfg: { omega: number; zeta: number } }>({ mode: 'idle', target: value, cfg: REEL.settle });
  const drag = useRef({ y0: 0, raw0: 0, moved: 0, k: 1, samples: [] as { t: number; raw: number }[] });
  const loop = useRef<ReturnType<typeof frameLoop> | null>(null);
  const cb = useRef(onChange);
  const val = useRef(value);
  useLayoutEffect(() => {
    cb.current = onChange;
    val.current = value;
  });

  const go = (target: number, mode: 'glide' | 'spring', cfg: { omega: number; zeta: number } = REEL.settle) => {
    m.current = { mode, target, cfg };
    if (reducedMotion()) {
      s.current = { x: target, v: 0 };
      setPos(target);
      m.current.mode = 'idle';
      if (target !== val.current) cb.current(target);
      return;
    }
    loop.current?.start();
  };

  useEffect(() => {
    loop.current = frameLoop((dt) => {
      const sp = s.current;
      const mm = m.current;
      let moving = true;
      if (mm.mode === 'glide') {
        const before = sp.x;
        sp.x = mm.target - (mm.target - sp.x) * Math.exp(-REEL.friction * dt);
        sp.v = (sp.x - before) / dt;
        if (Math.abs(mm.target - sp.x) < 0.002) {
          sp.x = mm.target;
          sp.v = 0;
          moving = false;
        }
      } else if (mm.mode === 'spring') moving = stepSpring(sp, mm.target, mm.cfg.omega, mm.cfg.zeta, dt);
      else moving = false;
      setPos(sp.x);
      if (!moving && mm.mode !== 'drag') {
        mm.mode = 'idle';
        if (mm.target !== val.current) cb.current(mm.target);
      }
      return moving;
    });
    // Поява: кожен барабан докручується до значення, на 70 мс пізніше за попередній
    const node = el.current;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (reducedMotion()) return;
        s.current = { x: Math.max(0, val.current - 3 - index), v: 0 };
        setPos(s.current.x);
        timer = setTimeout(() => go(val.current, 'spring'), index * REEL.stagger * 1000);
      },
      { threshold: 0.6 },
    );
    if (node) io.observe(node);
    // Колесо — свій слухач, бо React вішає wheel пасивним і не дає preventDefault
    const wheel: WheelState = { acc: 0, last: -Infinity };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const step = wheelStep(wheel, e.deltaY, e.deltaMode, e.timeStamp);
      if (!step) return;
      const from = m.current.mode === 'idle' ? val.current : m.current.target;
      go(Math.min(n - 1, Math.max(0, from + step)), 'spring', REEL.wheel);
    };
    node?.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      io.disconnect();
      clearTimeout(timer);
      node?.removeEventListener('wheel', onWheel);
      loop.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- цикл і слухачі живуть увесь час монтування
  }, [n]);

  // Значення змінили ззовні — докручуємо
  useEffect(() => {
    if (m.current.mode === 'idle' && value !== m.current.target) go(value, 'spring');
     
  }, [value]);

  const down = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const d = drag.current;
    d.y0 = e.clientY;
    d.raw0 = s.current.x;
    d.moved = 0;
    // Полотно лабораторії масштабоване: переводимо екранні px у px макета
    d.k = e.currentTarget.getBoundingClientRect().height / H || 1;
    d.samples = [{ t: e.timeStamp, raw: s.current.x }];
    m.current.mode = 'drag';
    loop.current?.stop();
  };
  const move = (e: PointerEvent) => {
    if (m.current.mode !== 'drag') return;
    const d = drag.current;
    const raw = d.raw0 - (e.clientY - d.y0) / d.k / row;
    d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y0));
    d.samples.push({ t: e.timeStamp, raw });
    while (d.samples.length > 2 && e.timeStamp - d.samples[1].t >= 30 && e.timeStamp - d.samples[0].t > 80) d.samples.shift();
    s.current.x = stretched(raw, 0, n - 1);
    setPos(s.current.x);
  };
  const up = (e: PointerEvent) => {
    if (m.current.mode !== 'drag') return;
    const d = drag.current;
    if (d.moved < 4) {
      // Дотик над чи під смугою — повернути той рядок до смуги
      const r = e.currentTarget.getBoundingClientRect();
      const dy = (e.clientY - (r.top + r.height / 2)) / d.k;
      const off = Math.round((Math.asin(Math.max(-1, Math.min(1, dy / R))) * 180) / Math.PI / REEL.angle);
      go(Math.min(n - 1, Math.max(0, val.current + off)), 'spring');
      return;
    }
    const v = flickVelocity(d.samples, e.timeStamp, d.samples[d.samples.length - 1].raw - d.raw0);
    const x = s.current.x;
    if (x < 0 || x > n - 1 || !v) {
      s.current.v = 0;
      go(Math.min(n - 1, Math.max(0, Math.round(x))), 'spring');
    } else go(landing(x, v, 0, n - 1), 'glide');
  };

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -n, End: n };
    const step = map[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const from = m.current.mode === 'idle' ? value : m.current.target;
    go(Math.min(n - 1, Math.max(0, from + step)), 'spring', REEL.wheel);
  };

  const first = Math.max(0, Math.ceil(pos - 4.5));
  const last = Math.min(n - 1, Math.floor(pos + 4.5));
  const rowsOf = (sharp: boolean) => {
    const out = [];
    for (let i = first; i <= last; i++) {
      const { angle, opacity, visible } = reelRow(i - pos);
      if (!visible) continue;
      out.push(
        <div
          key={i}
          className={`absolute inset-x-0 flex items-center justify-center text-[16px] tabular-nums ${sharp ? 'font-bold text-[#111]' : 'font-medium text-[#8a8a8a]'}`}
          style={{ top: (H - row) / 2, height: row, opacity: sharp ? 1 : opacity, transform: `translateZ(${-R}px) rotateX(${-angle}deg) translateZ(${R}px)`, backfaceVisibility: 'hidden' }}
        >
          {items[i]}
        </div>,
      );
    }
    return out;
  };
  const edge = (H - row) / 2;
  const hole = `linear-gradient(to bottom, #000 ${edge}px, transparent ${edge}px, transparent ${edge + row}px, #000 ${edge + row}px)`;

  return (
    <div
      ref={el}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={n - 1}
      aria-valuenow={value}
      aria-valuetext={items[value]}
      data-no-pan
      data-wheel
      className="relative cursor-grab touch-none outline-none select-none focus-visible:outline-2 focus-visible:outline-black active:cursor-grabbing"
      style={{ width, height: H }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={onKey}
    >
      <div aria-hidden className="absolute inset-0" style={{ perspective: REEL.depth * R, maskImage: hole, WebkitMaskImage: hole }}>
        {rowsOf(false)}
      </div>
      <div aria-hidden className="absolute inset-0" style={{ perspective: REEL.depth * R, clipPath: `inset(${edge}px 0 ${edge}px 0)` }}>
        {rowsOf(true)}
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
