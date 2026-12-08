import type { CSSProperties, ReactNode } from 'react';

/**
 * Примітиви «ескізу від руки» для концепту-креслення: тремтячі лінії з перехльостом на кутах,
 * хвилясті рядки замість тексту, стрілки, лінійки, планета з орбітою. Усе детерміноване від
 * `seed` — сервер і браузер малюють однаково, і той самий товар щоразу має той самий штрих.
 */

/** mulberry32 від FNV-1a рядка: однаковий seed — однаковий ряд чисел [0; 1) */
export function rng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v: number) => v.toFixed(1);
const jit = (r: () => number, a: number) => (r() - 0.5) * 2 * a;

/** Одна лінія від руки: трохи вигнута, кінці гуляють на `amp` */
export function handLine(r: () => number, x1: number, y1: number, x2: number, y2: number, amp = 1.2): string {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const bow = jit(r, Math.min(3, len * 0.02));
  const cx = mx + (-(y2 - y1) / len) * bow, cy = my + ((x2 - x1) / len) * bow;
  return `M${n(x1 + jit(r, amp))} ${n(y1 + jit(r, amp))}Q${n(cx)} ${n(cy)} ${n(x2 + jit(r, amp))} ${n(y2 + jit(r, amp))}`;
}

/** Прямокутник, як олівцем: чотири окремі лінії з перехльостом за кути */
export function handRect(r: () => number, x: number, y: number, w: number, h: number, over = 3): string {
  const o = () => over * (0.4 + r());
  return [
    handLine(r, x - o(), y, x + w + o(), y),
    handLine(r, x + w, y - o(), x + w, y + h + o()),
    handLine(r, x + w + o(), y + h, x - o(), y + h),
    handLine(r, x, y + h + o(), x, y - o()),
  ].join('');
}

/** Коло, як олівцем: трохи більше за оберт, радіус повільно «пливе» */
export function handCircle(r: () => number, cx: number, cy: number, rad: number): string {
  const start = r() * Math.PI * 2, phase = r() * 6, turns = 1.06 + r() * 0.08, steps = 56;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const a = start + (i / steps) * turns * Math.PI * 2;
    const k = rad * (1 + Math.sin(a * 2 + phase) * 0.025 + (i / steps) * 0.03);
    d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * k)} ${n(cy + Math.sin(a) * k)}`;
  }
  return d;
}

/** Хвилястий «рукописний» рядок: замінює текст там, де важливий ритм, а не зміст */
export function scribble(r: () => number, x: number, y: number, w: number, amp = 2.2): string {
  let d = `M${n(x)} ${n(y)}`, cx = x, up = true;
  while (cx < x + w) {
    if (r() < 0.06 && cx - x > 12 && x + w - cx > 12) {
      cx += 4 + r() * 4; // пробіл між «словами»
      d += `M${n(cx)} ${n(y + jit(r, 0.6))}`;
      continue;
    }
    cx += 1.6 + r() * 3;
    const spike = r() < 0.08 ? 2.2 : 1;
    d += `L${n(Math.min(cx, x + w))} ${n(y + (up ? -1 : 1) * amp * (0.35 + r() * 0.65) * spike)}`;
    up = !up;
  }
  return d;
}

/** Стрілка від руки: дуга з вигином `bend` (частка довжини) і наконечник із двох штрихів */
export function handArrow(r: () => number, x1: number, y1: number, x2: number, y2: number, bend = 0.2, head = 8): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * len * bend, cy = (y1 + y2) / 2 + ((x2 - x1) / len) * len * bend;
  const a = Math.atan2(y2 - cy, x2 - cx);
  const wing = (s: number) => {
    const b = a + Math.PI + s * (0.42 + jit(r, 0.08));
    return `M${n(x2)} ${n(y2)}L${n(x2 + Math.cos(b) * head)} ${n(y2 + Math.sin(b) * head)}`;
  };
  return `M${n(x1)} ${n(y1)}Q${n(cx)} ${n(cy)} ${n(x2)} ${n(y2)}${wing(1)}${wing(-1)}`;
}

/** Лінійка з поділками: довга — кожна п'ята */
export function ruler(x: number, y: number, len: number, step = 4, vertical = false, size = 4): string {
  let d = vertical ? `M${x} ${y}V${y + len}` : `M${x} ${y}H${x + len}`;
  for (let i = 0, p = 0; p <= len; i++, p += step) {
    const s = i % 5 === 0 ? size * 1.8 : size;
    d += vertical ? `M${x} ${n(y + p)}h${-s}` : `M${n(x + p)} ${y}v${s}`;
  }
  return d;
}

/** Зубчастий край (як відірваний чек) */
export function saw(x: number, y: number, w: number, tooth = 6, h = 5): string {
  let d = `M${x} ${y}`;
  for (let i = 1, p = x; p < x + w; i++) {
    p = Math.min(x + w, x + i * (tooth / 2));
    d += `L${n(p)} ${i % 2 ? y + h : y}`;
  }
  return d;
}

/** SVG без рамок: штрих кольором тексту, 1 px за будь-якого масштабу фрейму */
export function Ink({ w, h, children, className, style }: { w: number; h: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" stroke="currentColor" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden>
      {children}
    </svg>
  );
}

/** Ескіз планети: смуги, штрихування тіні й орбіта, передня половина якої — акцентом */
export function Planet({ seed, size, accent, solid = false }: { seed: string; size: number; accent: string; solid?: boolean }) {
  const r = rng(seed), R = size * 0.34, c = size / 2, id = `pl-${seed.replace(/[^a-z0-9]/gi, '')}`;
  const bands = Array.from({ length: 7 }, (_, i) => {
    const y = c - R + ((i + 0.7) / 7.4) * R * 2;
    let d = `M${n(c - R)} ${n(y)}`;
    for (let x = c - R; x <= c + R; x += 6) d += `L${n(x)} ${n(y + Math.sin(x * 0.05 + i) * 2.4 + jit(r, 0.8))}`;
    return d;
  });
  const hatch = Array.from({ length: 22 }, (_, i) => {
    const x = c + R * 0.1 + i * 3.4;
    return handLine(r, x, c - R, x - R * 0.6, c + R, 0.6);
  });
  const tilt = -14, rx = R * 1.55, ry = R * 0.32;
  const half = (front: boolean) => `M${n(c - rx)} ${n(c)}A${n(rx)} ${n(ry)} 0 0 ${front ? 0 : 1} ${n(c + rx)} ${n(c)}`;
  return (
    <Ink w={size} h={size}>
      <defs>
        <clipPath id={id}>
          <circle cx={c} cy={c} r={R} />
        </clipPath>
      </defs>
      <path d={half(false)} transform={`rotate(${tilt} ${c} ${c})`} stroke={accent} strokeOpacity={0.55} strokeDasharray="3 4" />
      {solid && <circle cx={c} cy={c} r={R} fill="currentColor" stroke="none" />}
      <g clipPath={`url(#${id})`} opacity={solid ? 0.35 : 0.8} style={solid ? { stroke: 'var(--ground)' } : undefined}>
        {bands.map((d, i) => (
          <path key={i} d={d} />
        ))}
        {hatch.map((d, i) => (
          <path key={`h${i}`} d={d} strokeOpacity={0.6} />
        ))}
      </g>
      <path d={handCircle(r, c, c, R)} />
      <path d={half(true)} transform={`rotate(${tilt} ${c} ${c})`} stroke={accent} strokeWidth={2} />
    </Ink>
  );
}
