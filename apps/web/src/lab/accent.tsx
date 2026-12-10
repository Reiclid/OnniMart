import type { CSSProperties } from 'react';
import { contrast, hexToOklch, oklchToHex } from '@/design/color';

/**
 * Палітра акценту: дві гілки — «синій океан» (глибокий, насичений) і «блакитне небо» (світлий,
 * повітряний). Шкала в OKLCH: рівні кроки світлості, тон сталий. Нейтральні — ті самі сірі каркаса;
 * акцент приходить лише туди, де дія або вибір.
 */
export type PaletteName = 'ocean' | 'sky' | 'ocean2' | 'sky2';

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
type Step = (typeof STEPS)[number];

const INK = '#111111';
const WHITE = '#ffffff';

function ramp(h: number, lc: [number, number][]): Record<Step, string> {
  return Object.fromEntries(STEPS.map((s, i) => [s, oklchToHex({ l: lc[i][0], c: lc[i][1], h })])) as Record<Step, string>;
}

/** Найбільша насиченість, яку sRGB ще показує на цій світлості й тоні (пошук поділом навпіл) */
export function maxChroma(l: number, h: number): number {
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 24; i++) {
    const c = (lo + hi) / 2;
    const back = hexToOklch(oklchToHex({ l, c, h }));
    if (Math.abs(back.c - c) < 0.004 && Math.abs(back.l - l) < 0.004) lo = c;
    else hi = c;
  }
  return lo;
}

/** Насичена шкала: на кожному кроці майже межа sRGB; тон зсувається від світлих (h0) до темних (h1) */
function vivid(ls: number[], h0: number, h1: number, k = 0.96): Record<Step, string> {
  return Object.fromEntries(
    STEPS.map((s, i) => {
      const h = h0 + ((h1 - h0) * i) / (STEPS.length - 1);
      return [s, oklchToHex({ l: ls[i], c: maxChroma(ls[i], h) * k, h })];
    }),
  ) as Record<Step, string>;
}

type Palette = {
  label: string;
  idea: string;
  hue: string;
  ramp: Record<Step, string>;
  /** Заливка кнопок, лінзи, вибраного */
  fill: Step;
  /** Текст на заливці */
  onFill: string;
  /** Акцент як текст і лінії на білому: посилання, радіо, лінія графіка */
  text: Step;
};

export const PALETTES: Record<PaletteName, Palette> = {
  ocean: {
    label: 'Синій океан',
    idea: 'Глибокий синій: впевнений, «банківський» спокій; біла кнопка-заливка читається звідусіль.',
    hue: '255°',
    ramp: ramp(255, [
      [0.975, 0.012],
      [0.94, 0.03],
      [0.88, 0.055],
      [0.79, 0.09],
      [0.68, 0.13],
      [0.58, 0.155],
      [0.49, 0.15],
      [0.41, 0.13],
      [0.33, 0.1],
      [0.25, 0.07],
    ]),
    fill: 600,
    onFill: WHITE,
    text: 600,
  },
  sky: {
    label: 'Блакитне небо',
    idea: 'Світлий блакитний: легкий і дружній; заливка світла, тож текст на ній темний, а посилання — глибшим тоном.',
    hue: '228°',
    ramp: ramp(228, [
      [0.98, 0.012],
      [0.955, 0.03],
      [0.91, 0.06],
      [0.85, 0.09],
      [0.79, 0.115],
      [0.72, 0.125],
      [0.62, 0.12],
      [0.5, 0.1],
      [0.39, 0.08],
      [0.28, 0.055],
    ]),
    fill: 300,
    onFill: INK,
    text: 700,
  },
  ocean2: {
    label: 'Океан · насичений',
    idea: 'Кобальт на межі sRGB: світлі кроки тягнуть у бірюзу, темні — в ультрамарин, як вода від мілини до глибини.',
    hue: '236° → 266°',
    ramp: vivid([0.975, 0.94, 0.88, 0.8, 0.7, 0.6, 0.52, 0.44, 0.36, 0.28], 236, 266),
    fill: 600,
    onFill: WHITE,
    text: 600,
  },
  sky2: {
    label: 'Небо · насичене',
    idea: 'Яскрава лазур у полудень: заливка світла й гучна, текст на ній темний; посилання — глибшою лазуррю.',
    hue: '222° → 250°',
    ramp: vivid([0.98, 0.955, 0.91, 0.85, 0.78, 0.71, 0.62, 0.52, 0.42, 0.32], 222, 250),
    fill: 500,
    onFill: INK,
    text: 700,
  },
};

/** CSS-змінні акценту для каркаса; без палітри — чорний, як було */
export function accentVars(name?: PaletteName): CSSProperties {
  if (!name) return {};
  const p = PALETTES[name];
  return {
    ['--acc' as string]: p.ramp[p.fill],
    ['--on-acc' as string]: p.onFill,
    ['--acc-text' as string]: p.ramp[p.text],
    ['--acc-soft' as string]: p.ramp[100],
    ['--acc-tint' as string]: p.ramp[50],
  };
}

const ratio = (a: string, b: string) => contrast(a, b).toFixed(1);
/** WCAG: 4,5 — звичайний текст, 3 — великий текст і елементи керування */
const grade = (r: number) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA великий' : '—');

function Column({ name }: { name: PaletteName }) {
  const p = PALETTES[name];
  const fill = p.ramp[p.fill];
  const text = p.ramp[p.text];
  const checks: [string, string, string][] = [
    ['Текст на заливці', p.onFill, fill],
    ['Акцент-текст на білому', text, WHITE],
    ['Заливка на білому (межа кнопки)', fill, WHITE],
  ];
  return (
    <div className="flex-1 space-y-5" style={accentVars(name)}>
      <div>
        <div className="flex items-baseline gap-3">
          <h3 className="text-[19px] font-bold">{p.label}</h3>
          <span className="font-mono text-[11px] text-[#767676]">oklch · тон {p.hue}</span>
        </div>
        <p className="mt-1 max-w-[460px] text-[13px] leading-snug text-[#555]">{p.idea}</p>
      </div>

      <div className="grid grid-cols-10">
        {STEPS.map((s) => {
          const hex = p.ramp[s];
          const onDark = contrast(hex, WHITE) >= contrast(hex, INK);
          return (
            <div key={s} className="flex h-24 flex-col justify-between p-1.5 text-[10px] tabular-nums" style={{ background: hex, color: onDark ? WHITE : INK }}>
              <span className="font-bold">
                {s}
                {s === p.fill && ' ●'}
                {s === p.text && s !== p.fill && ' ◆'}
              </span>
              <span className="font-mono">{hex.slice(1)}</span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 text-[11px] text-[#767676]">
        <span>● заливка — {p.fill}</span>
        <span>◆ текст і лінії — {p.text}</span>
        <span>тло-відтінок — 50, 100</span>
      </div>

      <table className="w-full text-[12px]">
        <tbody>
          {checks.map(([label, a, b]) => {
            const r = contrast(a, b);
            return (
              <tr key={label} className="border-t border-[#e5e5e5]">
                <td className="py-1.5">
                  <span className="mr-2 inline-flex h-5 w-8 items-center justify-center text-[11px] font-bold" style={{ background: b, color: a, boxShadow: '0 0 0 1px #e5e5e5' }}>
                    Аа
                  </span>
                  {label}
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">{ratio(a, b)}:1</td>
                <td className={`w-24 py-1.5 text-right font-semibold ${r >= 3 ? 'text-[#111]' : 'text-[#9a9a9a]'}`}>{grade(r)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Де живе акцент: лише дія й вибір */}
      <div className="space-y-3 bg-[var(--acc-tint)] p-4">
        <div className="text-[12px] font-semibold text-[#555]">Де акцент</div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-11 items-center bg-[var(--acc)] px-5 text-[14px] font-semibold text-[var(--on-acc)]">Стежити за ціною</span>
          <span className="flex h-11 items-center border border-[var(--acc-text)] bg-white px-5 text-[14px] font-semibold text-[var(--acc-text)]">Порівняти</span>
          <span className="text-[13px] font-semibold text-[var(--acc-text)]">Усі ›</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {['0,33 л', '0,5 л', '1 л'].map((t, i) => (
            <span key={t} className={`border px-3 py-1.5 text-[13px] ${i === 1 ? 'border-[var(--acc)] bg-[var(--acc)] text-[var(--on-acc)]' : 'border-[#cfcfcf] bg-white text-[#333]'}`}>
              {t}
            </span>
          ))}
          <span className="flex items-center gap-2 bg-white px-3 text-[13px]">
            <span className="h-4 w-4 rounded-full border-[5px] border-[var(--acc-text)]" />
            Будь-яка знижка
          </span>
        </div>
        <svg viewBox="0 0 300 60" className="h-[60px] w-full bg-white" aria-hidden>
          <path d="M0 40 L50 36 L100 42 L150 30 L200 34 L250 22 L300 26" fill="none" stroke="#b8b8b8" strokeWidth={1.5} />
          <path d="M0 46 L50 44 L100 48 L150 38 L200 40 L250 30 L300 32" fill="none" style={{ stroke: 'var(--acc-text)' }} strokeWidth={2.5} />
        </svg>
        <div className="text-[12px] leading-snug text-[#555]">
          Ціни, знижки й текст лишаються чорними: акцент не змагається з цифрами. Бейдж знижки — чорний, щоб «−15 %» не плутали з кнопкою.
        </div>
      </div>
    </div>
  );
}

/** Фрейм палітри: гілки поруч, з контрастом WCAG */
export function PaletteBoard({ names = ['ocean', 'sky'], title = 'Палітра · акцент' }: { names?: PaletteName[]; title?: string }) {
  return (
    <div className="w-[1180px] bg-white p-8 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]">
      <div className="mb-6 flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">{title}</h2>
        <span className="text-[13px] text-[#767676]">нейтральні — сірі каркаса · акцент один · контраст за WCAG 2.2</span>
      </div>
      <div className="flex gap-10">
        {names.map((n) => (
          <Column key={n} name={n} />
        ))}
      </div>
    </div>
  );
}
