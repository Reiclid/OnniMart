'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { flickVelocity, frameLoop, magnetize, REEL, reducedMotion, reelRow, stepDetent, stepSpring, wheelStep, type Spring, type WheelState } from '@/lib/spring';

export type ReelSpec = { count: number; item: (i: number) => string; value: number; onChange: (i: number) => void; label: string; width: number };

/** Кілька барабанів з однією смугою вибору поперек усіх */
export function ReelGroup({ reels, label, row = 32, rows = 7, suffix }: { reels: ReelSpec[]; label: string; row?: number; rows?: number; suffix?: string }) {
  const H = row * rows;
  return (
    <div role="group" aria-label={label} className="relative inline-flex items-stretch" style={{ height: H }}>
      <div aria-hidden className="absolute inset-x-0 bg-[var(--acc-soft,var(--color-brand-soft))]" style={{ top: (H - row) / 2, height: row }} />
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

type Mode = 'idle' | 'drag' | 'free' | 'spring';

function Reel({ count: n, item, value, onChange, label, width, row, rows, index }: ReelSpec & { row: number; rows: number; index: number }) {
  const el = useRef<HTMLDivElement>(null);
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

  const go = (target: number, mode: 'free' | 'spring', cfg: { omega: number; zeta: number } = REEL.settle) => {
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
      if (mm.mode === 'free') {
        // Вільне обертання з магнітними фіксаторами; де зупинився — те й значення
        moving = stepDetent(sp, dt, 0, n - 1);
        if (!moving) mm.target = sp.x;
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
    s.current.x = magnetize(raw, 0, n - 1);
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
    s.current.v = flickVelocity(d.samples, e.timeStamp, d.samples[d.samples.length - 1].raw - d.raw0);
    // Без розгону — пружиною до найближчого: рівно між двома значеннями магніти тягнуть однаково, і барабан завис би
    go(Math.min(n - 1, Math.max(0, Math.round(s.current.x))), s.current.v ? 'free' : 'spring');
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
          className={`absolute inset-x-0 flex items-center justify-center text-[16px] tabular-nums ${sharp ? 'font-bold' : 'font-medium text-fg-muted'}`}
          style={{ top: (H - row) / 2, height: row, opacity: sharp ? 1 : opacity, transform: `translateZ(${-R}px) rotateX(${-angle}deg) translateZ(${R}px)`, backfaceVisibility: 'hidden' }}
        >
          {item(i)}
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
      aria-valuetext={item(value)}
      data-no-pan
      data-wheel
      className="relative cursor-grab touch-none outline-none select-none focus-visible:outline-2 focus-visible:outline-brand active:cursor-grabbing"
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
