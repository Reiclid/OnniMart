'use client';

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { contrast, oklchToHex } from '@/design/color';
import { maxChroma } from './accent';

/**
 * Кольорове коло для акценту: тон — по колу, насиченість — від центру до краю (частка межі sRGB для
 * цього тону), світлість — повзунком. Схема (протилежний, трикутник…) — точки на тому самому колі;
 * будь-яку можна тягнути, схема крутиться цілою. Каркаси «свій акцент» беруть колір звідси наживо.
 */

type SchemeDef = {
  name: string;
  offsets: readonly number[];
  /** Світлість окремих партнерів незалежно від перемикача: own — своя для тону, same — як в акценту */
  light?: Readonly<Record<number, 'own' | 'same'>>;
};
type SchemeKey = 'chosen' | 'single' | 'complementary' | 'analogous' | 'split' | 'triad' | 'square';

export const WHEEL_SCHEMES: Record<SchemeKey, SchemeDef> = {
  // Обрано 09.12: трикутник на світлості акценту + протилежний на своїй (жовтий світлий, не оливковий)
  chosen: { name: 'Трикутник + протилежний', offsets: [0, 120, 240, 180], light: { 120: 'same', 240: 'same', 180: 'own' } },
  single: { name: 'Лише акцент', offsets: [0] },
  complementary: { name: 'Протилежний', offsets: [0, 180] },
  analogous: { name: 'Сусідні', offsets: [0, -30, 30] },
  split: { name: 'Розщеплений', offsets: [0, 150, 210] },
  triad: { name: 'Трикутник', offsets: [0, 120, 240] },
  square: { name: 'Квадрат', offsets: [0, 90, 180, 270] },
};
export type WheelScheme = SchemeKey;

/** own — кожен партнер схеми на своїй найкращій світлості; same — на світлості акценту */
export type Accent = { hue: number; l: number; c: number; scheme: WheelScheme; partners: 'own' | 'same' };

const KEY = 'onnimart-lab-accent';
/** Типовий — кобальт концепту «креслення» (#0a4bff) зі схемою, яку обрав власник */
const DEFAULT: Accent = { hue: 264, l: 0.52, c: 0.98, scheme: 'chosen', partners: 'same' };
const INK = '#111111';
const WHITE = '#ffffff';

let state: Accent = DEFAULT;
let loaded = false;
const subs = new Set<() => void>();

const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

function load() {
  if (loaded || typeof localStorage === 'undefined') return;
  loaded = true;
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof v !== 'object' || v === null) return;
    const o = v as Record<string, unknown>;
    state = {
      hue: num(o.hue, 0, 360) ? (o.hue as number) : DEFAULT.hue,
      l: num(o.l, 0.3, 0.9) ? (o.l as number) : DEFAULT.l,
      c: num(o.c, 0, 1) ? (o.c as number) : DEFAULT.c,
      scheme: typeof o.scheme === 'string' && o.scheme in WHEEL_SCHEMES ? (o.scheme as WheelScheme) : DEFAULT.scheme,
      partners: o.partners === 'same' ? 'same' : 'own',
    };
  } catch {
    // зіпсований запис — лишаємо типовий
  }
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

/** Поточний акцент кола — спільний для кола й каркасів */
export function useAccent(): Accent {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => DEFAULT,
  );
}

export function setAccent(patch: Partial<Accent>) {
  load();
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}

const norm = (h: number) => ((h % 360) + 360) % 360;

/** Колір на колі: світлість l, тон h, насиченість — частка c від межі sRGB */
export const tone = (l: number, h: number, c: number) => oklchToHex({ l, c: maxChroma(l, norm(h)) * c, h: norm(h) });

const cusps = new Map<number, number>();
/** Світлість, на якій тон найсоковитіший (вершина межі sRGB): жовтий ~0,9, червоний ~0,63, синій ~0,45 */
function cusp(h: number) {
  const key = Math.round(norm(h));
  let best = cusps.get(key);
  if (best === undefined) {
    best = 0.5;
    for (let l = 0.4, top = 0; l <= 0.92; l += 0.01) {
      const c = maxChroma(l, key);
      if (c > top) [top, best] = [c, l];
    }
    cusps.set(key, best);
  }
  return best;
}

/**
 * Кольори схеми: акцент — на вибраній світлості; кожен партнер — на власній найкращій світлості для свого
 * тону, бо жовтий на світлості кобальту стає оливковим. Зсув світлості акценту від його вершини переносимо
 * на партнерів наполовину — темніший акцент дає трохи темніших партнерів.
 */
const partnerL = (a: Accent, o: number, mode: 'own' | 'same') =>
  o === 0 || mode === 'same' ? a.l : Math.min(0.92, Math.max(0.4, cusp(norm(a.hue + o)) + (a.l - cusp(a.hue)) / 2));

export function schemeColors(a: Accent) {
  const def = WHEEL_SCHEMES[a.scheme];
  return def.offsets.map((o) => {
    const hue = norm(a.hue + o);
    const l = partnerL(a, o, def.light?.[o] ?? a.partners);
    return { o, hue, l, hex: tone(l, hue, a.c) };
  });
}

/**
 * Вкраплення в іконках — завжди з обраної схеми, хоч би яку схему показує коло: «тепле» (+120°, з кобальтом —
 * червоний) і «холодне» (+240°, зелений) — на світлості акценту, «сонце» (протилежний, жовтий) — лише як
 * заливка під лініями, бо на білому світлий жовтий не читається лінією.
 */
export function tintVars(a: Accent, accText: string): CSSProperties {
  return {
    ['--tint-acc' as string]: accText,
    ['--tint-warm' as string]: tone(a.l, a.hue + 120, a.c),
    ['--tint-cool' as string]: tone(a.l, a.hue + 240, a.c),
    ['--tint-sun' as string]: tone(partnerL(a, 180, 'own'), a.hue + 180, a.c),
  };
}

/** Ролі акценту для каркаса: заливка, текст на ній, акцент-текст на білому (≥ 4,5:1), відтінки тла */
export function customVars(a: Accent): CSSProperties {
  const fill = tone(a.l, a.hue, a.c);
  const onFill = contrast(fill, WHITE) >= contrast(fill, INK) ? WHITE : INK;
  let tl = Math.min(a.l, 0.62);
  let text = tone(tl, a.hue, a.c);
  while (contrast(text, WHITE) < 4.5 && tl > 0.2) {
    tl -= 0.02;
    text = tone(tl, a.hue, a.c);
  }
  return {
    ['--acc' as string]: fill,
    ['--on-acc' as string]: onFill,
    ['--acc-text' as string]: text,
    ['--acc-soft' as string]: tone(0.94, a.hue, Math.min(a.c, 0.4)),
    ['--acc-tint' as string]: tone(0.975, a.hue, Math.min(a.c, 0.3)),
    ...tintVars(a, text),
  };
}

const SIZE = 440;
const RES = 260;

/** Диск: кожен піксель — OKLCH на поточній світлості; перемальовується лише при зміні світлості */
function Disc({ l }: { l: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const raf = requestAnimationFrame(() => {
      const max = Array.from({ length: 360 }, (_, h) => maxChroma(l, h));
      const img = ctx.createImageData(RES, RES);
      const half = RES / 2;
      for (let y = 0; y < RES; y++) {
        for (let x = 0; x < RES; x++) {
          const dx = x - half + 0.5;
          const dy = y - half + 0.5;
          const r = Math.hypot(dx, dy) / half;
          if (r > 1) continue;
          const h = norm((Math.atan2(dx, -dy) * 180) / Math.PI);
          const n = parseInt(oklchToHex({ l, c: max[Math.round(h) % 360] * r, h }).slice(1), 16);
          const i = (y * RES + x) * 4;
          img.data[i] = (n >> 16) & 255;
          img.data[i + 1] = (n >> 8) & 255;
          img.data[i + 2] = n & 255;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return () => cancelAnimationFrame(raf);
  }, [l]);
  return <canvas ref={ref} width={RES} height={RES} className="absolute inset-0 h-full w-full rounded-full" aria-hidden />;
}

/** Коло з точками схеми: тягніть будь-яку — схема крутиться; від центру — менша насиченість */
function Wheel({ a }: { a: Accent }) {
  const box = useRef<HTMLDivElement>(null);
  const grab = useRef<number | null>(null);
  const offsets = WHEEL_SCHEMES[a.scheme].offsets;
  const colors = schemeColors(a);
  const R = SIZE / 2;
  const at = (h: number) => {
    const rr = R * Math.max(0.06, a.c);
    const t = (h * Math.PI) / 180;
    return [R + rr * Math.sin(t), R - rr * Math.cos(t)];
  };
  const pick = (e: ReactPointerEvent, start: boolean) => {
    const rect = box.current!.getBoundingClientRect();
    // Полотно лабораторії масштабоване: рахуємо в частках кола, а не в пікселях
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const angle = norm((Math.atan2(x, -y) * 180) / Math.PI);
    if (start) {
      // Найближча точка схеми — її й тягнемо; поруч жодної — головна стрибає сюди
      const d = offsets.map((o) => {
        const [px, py] = at(a.hue + o);
        return Math.hypot(px / R - 1 - x, py / R - 1 - y);
      });
      const i = d.indexOf(Math.min(...d));
      grab.current = d[i] < 0.12 ? i : 0;
    }
    setAccent({ hue: Math.round(norm(angle - offsets[grab.current ?? 0])), c: Math.min(1, Math.max(0, Math.hypot(x, y))) });
  };
  const hues = offsets.map((o) => norm(a.hue + o));
  return (
    <div
      ref={box}
      data-no-pan
      role="slider"
      tabIndex={0}
      aria-label="Тон акценту"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={Math.round(a.hue)}
      aria-valuetext={`${Math.round(a.hue)}°`}
      className="relative shrink-0 cursor-crosshair touch-none rounded-full outline-none select-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-4"
      style={{ width: SIZE, height: SIZE }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e, true);
      }}
      onPointerMove={(e) => grab.current !== null && pick(e, false)}
      onPointerUp={() => (grab.current = null)}
      onPointerCancel={() => (grab.current = null)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 1;
        const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
        if (d === undefined) return;
        e.preventDefault();
        setAccent({ hue: norm(a.hue + d) });
      }}
    >
      <Disc l={a.l} />
      <svg className="pointer-events-none absolute inset-0 overflow-visible" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
        {hues.length > 1 && (
          <polygon points={hues.map((h) => at(h).join(',')).join(' ')} fill="none" stroke="#111" strokeWidth={2} strokeDasharray={hues.length === 2 ? undefined : '0'} />
        )}
        <circle cx={R} cy={R} r={3} fill="#111" />
        {hues.map((h, i) => {
          const [x, y] = at(h);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={i === 0 ? 17 : 12} fill={colors[i].hex} stroke="#fff" strokeWidth={4} />
              <circle cx={x} cy={y} r={i === 0 ? 19 : 14} fill="none" stroke="#111" strokeWidth={1.5} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Range({ label, value, min, max, step, onChange, show }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show: string }) {
  return (
    <label className="flex items-center gap-3 text-[13px]">
      <span className="w-24 text-[#555]">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="flex-1 accent-[#111]" />
      <span className="w-14 text-right font-mono tabular-nums">{show}</span>
    </label>
  );
}

const ratio = (a: string, b: string) => contrast(a, b).toFixed(1);

/** Фрейм «Палітра 3 · коло»: налаштування акценту наживо */
export function WheelBoard() {
  const a = useAccent();
  const colors = schemeColors(a);
  const vars = customVars(a);
  return (
    <div className="w-[1120px] bg-white p-8 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" style={vars}>
      <div className="mb-6 flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">Палітра 3 · коло</h2>
        <span className="text-[13px] text-[#767676]">тягніть точку по колу — тон; до центру — тихіше · стрілки ← → — по 1°, із Shift — по 10°</span>
      </div>
      <div className="flex gap-10">
        <div className="space-y-4">
          <Wheel a={a} />
          <div className="space-y-2" data-no-pan>
            <Range label="Світлість" value={a.l} min={0.35} max={0.85} step={0.01} onChange={(l) => setAccent({ l })} show={`${Math.round(a.l * 100)}%`} />
            <Range label="Насиченість" value={a.c} min={0} max={1} step={0.01} onChange={(c) => setAccent({ c })} show={`${Math.round(a.c * 100)}%`} />
            <Range label="Тон" value={a.hue} min={0} max={359} step={1} onChange={(hue) => setAccent({ hue })} show={`${Math.round(a.hue)}°`} />
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-6">
          <div role="radiogroup" aria-label="Схема" className="grid grid-cols-3 gap-px bg-[#cfcfcf] p-px" data-no-pan>
            {(Object.keys(WHEEL_SCHEMES) as WheelScheme[]).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={a.scheme === s}
                onClick={() => setAccent({ scheme: s })}
                className={`px-3 py-2 text-left text-[13px] ${a.scheme === s ? 'bg-[#111] font-semibold text-white' : 'bg-white hover:bg-[#f5f5f5]'}`}
              >
                {WHEEL_SCHEMES[s].name}
                <span className={`block font-mono text-[11px] ${a.scheme === s ? 'text-[#cfcfcf]' : 'text-[#8a8a8a]'}`}>{WHEEL_SCHEMES[s].offsets.map((o) => `${o > 0 ? '+' : ''}${o}°`).join(' ')}</span>
              </button>
            ))}
          </div>

          <div role="radiogroup" aria-label="Світлість партнерів" className="flex items-center gap-3 text-[13px]" data-no-pan>
            <span className="text-[#555]">Світлість партнерів</span>
            <div className="flex gap-px bg-[#cfcfcf] p-px">
              {(
                [
                  ['own', 'своя для кожного тону'],
                  ['same', 'як в акценту'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={a.partners === v}
                  onClick={() => setAccent({ partners: v })}
                  className={`px-3 py-1.5 ${a.partners === v ? 'bg-[#111] font-semibold text-white' : 'bg-white hover:bg-[#f5f5f5]'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            {colors.map((c, i) => {
              const ink = contrast(c.hex, WHITE) >= contrast(c.hex, INK) ? WHITE : INK;
              return (
                <div key={c.o} className="flex h-36 flex-1 flex-col justify-between p-3 text-[12px] tabular-nums" style={{ background: c.hex, color: ink }}>
                  <span className="font-bold">{i === 0 ? 'Акцент' : `${c.o > 0 ? '+' : ''}${c.o}°`}</span>
                  <span>
                    <span className="block font-mono text-[14px] font-bold">{c.hex}</span>
                    <span className="block">
                      тон {Math.round(c.hue)}° · світлість {Math.round(c.l * 100)}%
                    </span>
                    <span className="block">
                      білий {ratio(c.hex, WHITE)} · чорний {ratio(c.hex, INK)}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-3 bg-[var(--acc-tint)] p-4">
            <div className="text-[12px] font-semibold text-[#555]">Як виглядає</div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-11 items-center bg-[var(--acc)] px-5 text-[14px] font-semibold text-[var(--on-acc)]">Стежити за ціною</span>
              <span className="flex h-11 items-center border border-[var(--acc-text)] bg-white px-5 text-[14px] font-semibold text-[var(--acc-text)]">Порівняти</span>
              <span className="text-[13px] font-semibold text-[var(--acc-text)]">Усі ›</span>
              {colors.slice(1).map((c) => (
                <span key={c.o} className="px-2 py-1 text-[12px] font-bold" style={{ background: c.hex, color: contrast(c.hex, WHITE) >= contrast(c.hex, INK) ? WHITE : INK }}>
                  −15%
                </span>
              ))}
            </div>
            <svg viewBox="0 0 300 70" className="h-[70px] w-full bg-white" aria-hidden>
              {colors.map((c, i) => (
                <path key={c.o} d={`M0 ${48 - i * 9} L50 ${44 - i * 8} L100 ${50 - i * 9} L150 ${38 - i * 7} L200 ${42 - i * 8} L250 ${28 - i * 6} L300 ${32 - i * 7}`} fill="none" stroke={i === 0 ? 'var(--acc-text)' : c.hex} strokeWidth={i === 0 ? 2.5 : 1.5} />
              ))}
            </svg>
            <div className="text-[12px] leading-snug text-[#555]">
              Акцент-текст (посилання, лінія графіка) темнішає сам, доки не дасть 4,5:1 на білому: зараз <span className="font-mono">{String(vars['--acc-text' as keyof CSSProperties])}</span>,{' '}
              {ratio(String(vars['--acc-text' as keyof CSSProperties]), WHITE)}:1. «Своя світлість»: кожен партнер на найсоковитішій для свого тону (жовтий світлий, синій темніший), тож жовтий не стає оливковим; «як в акценту» — усі на одній світлості. Каркаси «7 · свій акцент» змінюються разом із колом.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
