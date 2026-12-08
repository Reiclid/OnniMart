import type { CSSProperties, ReactNode } from 'react';

/**
 * Примітиви креслення для концепту: точні тонкі лінії без тремтіння — рамки з будівельними
 * лініями за кутами, рядки-заглушки замість тексту, стрілки, лінійки, розмірні лінії, глобус з
 * орбітою. Варіації (довжини рядків тощо) детерміновані від `seed` — сервер і браузер малюють
 * однаково, і той самий товар щоразу має той самий малюнок.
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

/** Прямокутник із будівельними лініями: сторони виходять за кути на `over` */
export function frame(x: number, y: number, w: number, h: number, over = 4): string {
  return `M${x - over} ${y}H${x + w + over}M${x - over} ${y + h}H${x + w + over}M${x} ${y - over}V${y + h + over}M${x + w} ${y - over}V${y + h + over}`;
}

/** Рядки-заглушки замість тексту: прямі відрізки різної довжини з пропусками між «словами» */
export function textLines(r: () => number, x: number, y: number, w: number, rows = 1, gap = 6): string {
  let d = '';
  for (let row = 0; row < rows; row++) {
    const end = x + (row === rows - 1 && rows > 1 ? w * (0.35 + r() * 0.3) : w * (0.8 + r() * 0.2));
    for (let cx = x; cx < end; ) {
      const len = Math.min(end - cx, 6 + r() * 22);
      d += `M${n(cx)} ${n(y + row * gap)}h${n(len)}`;
      cx += len + 3;
    }
  }
  return d;
}

/** Стрілка: пряма або дуга з вигином `bend` (частка довжини), наконечник із двох штрихів */
export function arrow(x1: number, y1: number, x2: number, y2: number, bend = 0, head = 7): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * len * bend, cy = (y1 + y2) / 2 + ((x2 - x1) / len) * len * bend;
  const a = Math.atan2(y2 - cy, x2 - cx);
  const wing = (s: number) => `M${n(x2)} ${n(y2)}L${n(x2 + Math.cos(a + Math.PI + s * 0.45) * head)} ${n(y2 + Math.sin(a + Math.PI + s * 0.45) * head)}`;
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

/** Розмірна лінія з засічками на кінцях */
export function dimension(x1: number, x2: number, y: number, tick = 4): string {
  return `M${x1} ${y}H${x2}M${x1} ${y - tick}v${tick * 2}M${x2} ${y - tick}v${tick * 2}`;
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

/** SVG без рамок: штрих кольором тексту, 1 px */
export function Ink({ w, h, children, className, style }: { w: number; h: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" stroke="currentColor" strokeWidth={1} strokeLinecap="square" className={className} style={style} aria-hidden>
      {children}
    </svg>
  );
}

/** Глобус-каркас: паралелі й меридіани, орбіта — задня половина пунктиром, передня акцентом */
export function Globe({ size, accent, solid = false }: { size: number; accent: string; solid?: boolean }) {
  const R = size * 0.34, c = size / 2, tilt = -14, rx = R * 1.55, ry = R * 0.32;
  const half = (front: boolean) => `M${n(c - rx)} ${n(c)}A${n(rx)} ${n(ry)} 0 0 ${front ? 0 : 1} ${n(c + rx)} ${n(c)}`;
  return (
    <Ink w={size} h={size}>
      <path d={half(false)} transform={`rotate(${tilt} ${c} ${c})`} stroke={accent} strokeOpacity={0.6} strokeDasharray="3 4" />
      <circle cx={c} cy={c} r={R} fill={solid ? 'currentColor' : 'none'} />
      <g opacity={solid ? 0.45 : 0.7} style={solid ? { stroke: 'var(--ground)' } : undefined}>
        {[-0.6, -0.3, 0, 0.3, 0.6].map((f) => {
          const y = c + f * R, w = Math.sqrt(1 - f * f) * R;
          return <ellipse key={f} cx={c} cy={y} rx={w} ry={w * 0.16} />;
        })}
        {[0.35, 0.75].map((f) => (
          <ellipse key={f} cx={c} cy={c} rx={R * f} ry={R} />
        ))}
        <path d={`M${c} ${c - R}V${c + R}`} />
      </g>
      <path d={half(true)} transform={`rotate(${tilt} ${c} ${c})`} stroke={accent} strokeWidth={2} />
    </Ink>
  );
}
