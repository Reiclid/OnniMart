'use client';

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

/**
 * 3D-тіла (обрано власником 09.12): чистий CSS 3D, без бібліотек. Кожне щось означає: розгортка — порожній
 * пошук, коробка — порожнє обране, дзига — 404, кубик, що котиться, — оновлення цін, стовпчики — знижка,
 * стопка кубів — фасування. Як вони стоять на сторінках — у кінці файлу; решта варіантів — у /lab#shapes.
 */

export const GROUND = '#0a4bff';
export const INK = '#f4f1e6';
const HOT = '#ff5b1f';
const EASE = 'cubic-bezier(.2,.8,.2,1)';
export const SPRING = 'cubic-bezier(.3,1.5,.5,1)';
const ROLL = 56;

export const CSS = `
.om-shapes { font-family: var(--f-medeo), system-ui, sans-serif; font-feature-settings: 'ss03', 'ss04', 'ss05', 'ss06'; }
.om-shapes [data-accent] { font-weight: 800; font-variation-settings: 'opsz' 32; letter-spacing: -0.035em; }
.om-shapes .p3 { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-style: preserve-3d; }
.om-shapes .f3 { position: absolute; transform-style: preserve-3d; }
.om-shapes .om-noscroll { scrollbar-width: none; }
.om-shapes .om-noscroll::-webkit-scrollbar { display: none; }
.om3-spin-slow { animation: om3-spin 28s linear infinite; }
@keyframes om3-spin { to { transform: rotateY(360deg); } }
.om3-roll { animation: om3-roll 1.2s cubic-bezier(.55,0,.35,1) infinite; }
.om3-belt { animation: om3-belt 1.2s cubic-bezier(.55,0,.35,1) infinite; }
@keyframes om3-roll { 0% { transform: rotateZ(0); } 62%, 100% { transform: rotateZ(90deg); } }
@keyframes om3-belt { 0% { transform: translateX(0); } 62%, 100% { transform: translateX(-${ROLL}px); } }
.om3-flap { animation: om3-flap 2.4s ease-in-out infinite; }
@keyframes om3-flap { 0%, 100% { transform: rotateX(-6deg); } 50% { transform: rotateX(5deg); } }
.om3-drop { animation: om3-drop .9s both; }
@keyframes om3-drop {
  0% { transform: translateY(-190px) rotateY(0); animation-timing-function: cubic-bezier(.5,0,1,1); }
  62% { transform: translateY(0) rotateY(160deg); animation-timing-function: ease-out; }
  78% { transform: translateY(-14px) rotateY(190deg); animation-timing-function: ease-in; }
  100% { transform: translateY(0) rotateY(210deg); }
}
.om3-pop { animation: om3-pop .4s .55s ${SPRING} both; }
@keyframes om3-pop { from { opacity: 0; transform: translateY(6px) scale(.9); } }
.om3-toast { animation: om3-toast 3.6s ${EASE} both; }
@keyframes om3-toast { 0% { transform: translateY(-130%); } 12%, 86% { transform: translateY(0); } 100% { transform: translateY(-130%); } }

@media (prefers-reduced-motion: reduce) {
  .om-shapes *, .om-shapes *::before { transition-duration: 0s !important; transition-delay: 0s !important; animation: none !important; }
}
`;

export type Look = 'fill' | 'line';
export type Mode = 'auto' | Look;
export const ModeCtx = createContext<Mode>('auto');
/** Задумана фарба фігури, якщо зверху не вибрано «усе фарбою» чи «усе контуром» */
export const useLook = (pref: Look): Look => {
  const mode = useContext(ModeCtx);
  return mode === 'auto' ? pref : mode;
};

/** Кольори тіл: на кобальтовій плитці — крейда, в інтерфейсі (біле тло) — кобальт */
type Colors = { edge: string; ink: string; hot: string };
const ON_BLUE: Colors = { edge: GROUND, ink: INK, hot: HOT };
export const ON_WHITE: Colors = { edge: '#ffffff', ink: GROUND, hot: HOT };
export const PaintCtx = createContext<Colors>(ON_BLUE);
const usePaint = () => {
  const c = useContext(PaintCtx);
  return (look: Look, hot?: boolean): CSSProperties =>
    look === 'fill' ? { background: hot ? c.hot : c.ink, border: `1.5px solid ${c.edge}`, color: c.edge } : { background: 'transparent', border: `1.5px solid ${hot ? c.hot : c.ink}`, color: c.ink };
};

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Точка в просторі: усе всередині лишається 3D */
export function N({ t, className = '', style, children }: { t?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`p3 ${className}`} style={{ transform: t, ...style }}>
      {children}
    </div>
  );
}

/** Сцена в точці (x, y) батька з перспективою; k — масштаб, view — нахил камери */
export function Stage({ x = '50%', y, k = 1, view, children }: { x?: number | string; y: number; k?: number; view: string; children: ReactNode }) {
  return (
    <N style={{ left: x, top: y }} t={`scale3d(${k}, ${k}, ${k}) ${view}`}>
      {children}
    </N>
  );
}

/** Грань з центром у точці */
function Face({ w, h, t, look, hot, children }: { w: number; h: number; t: string; look: Look; hot?: boolean; children?: ReactNode }) {
  const paint = usePaint();
  return (
    <div className="f3 grid place-items-center" style={{ left: -w / 2, top: -h / 2, width: w, height: h, transform: t, ...paint(look, hot) }}>
      {children}
    </div>
  );
}

/** Прямокутне тіло з центром у точці; open — без верхньої грані */
export function Box({ w, h = w, d = w, look, hot, open, front }: { w: number; h?: number; d?: number; look: Look; hot?: boolean; open?: boolean; front?: ReactNode }) {
  return (
    <div className="p3">
      <Face w={w} h={h} t={`translateZ(${d / 2}px)`} look={look} hot={hot}>
        {front}
      </Face>
      <Face w={w} h={h} t={`rotateY(180deg) translateZ(${d / 2}px)`} look={look} hot={hot} />
      <Face w={d} h={h} t={`rotateY(90deg) translateZ(${w / 2}px)`} look={look} hot={hot} />
      <Face w={d} h={h} t={`rotateY(-90deg) translateZ(${w / 2}px)`} look={look} hot={hot} />
      {!open && <Face w={w} h={d} t={`rotateX(90deg) translateZ(${h / 2}px)`} look={look} hot={hot} />}
      <Face w={w} h={d} t={`rotateX(-90deg) translateZ(${h / 2}px)`} look={look} hot={hot} />
    </div>
  );
}

/** Правильна n-кутна піраміда: основа з апотемою r на висоті 0, верхівка на h вище */
export function Cone({ n = 4, r, h, look, hot }: { n?: number; r: number; h: number; look: Look; hot?: boolean }) {
  const c = useContext(PaintCtx);
  const side = 2 * r * Math.tan(Math.PI / n);
  const l = Math.hypot(h, r);
  const tilt = (Math.atan2(r, h) * 180) / Math.PI;
  const R = r / Math.cos(Math.PI / n);
  const fill = look === 'fill' ? (hot ? c.hot : c.ink) : 'none';
  const stroke = look === 'fill' ? c.edge : hot ? c.hot : c.ink;
  const base = Array.from({ length: n }, (_, k) => {
    const a = Math.PI / 2 - Math.PI / n + (k * 2 * Math.PI) / n;
    return `${R + R * Math.cos(a)},${R + R * Math.sin(a)}`;
  }).join(' ');
  return (
    <div className="p3">
      {Array.from({ length: n }, (_, i) => (
        <svg
          key={i}
          className="absolute overflow-visible"
          width={side}
          height={l}
          style={{ left: -side / 2, top: -l, transformOrigin: '50% 100%', transform: `rotateY(${(i * 360) / n}deg) translateZ(${r}px) rotateX(${tilt}deg)` }}
        >
          <polygon points={`${side / 2},0.75 ${side - 0.75},${l - 0.75} 0.75,${l - 0.75}`} fill={fill} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
        </svg>
      ))}
      <svg className="absolute overflow-visible" width={2 * R} height={2 * R} style={{ left: -R, top: -R, transform: 'rotateX(90deg)' }}>
        <polygon points={base} fill={fill} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/** Куб, що котиться по стрічці; onRoll — після кожного перекату */
export function Roller({ onRoll }: { onRoll?: () => void }) {
  const look = useLook('line');
  const c = useContext(PaintCtx);
  return (
    <N className="om3-belt">
      <div
        className="f3"
        style={{
          left: -4.5 * ROLL,
          top: -ROLL / 2,
          width: 8 * ROLL,
          height: ROLL,
          transform: 'rotateX(90deg)',
          backgroundImage: `repeating-linear-gradient(90deg, ${c.ink} 0 1.5px, transparent 1.5px ${ROLL}px)`,
          maskImage: 'linear-gradient(90deg, transparent, #000 35%, #000 65%, transparent)',
          opacity: 0.55,
        }}
      />
      <div className="f3 om3-roll" onAnimationIteration={onRoll} style={{ left: -ROLL / 2, top: -ROLL, width: ROLL, height: ROLL, transformOrigin: '100% 100% 0' }}>
        <N style={{ left: ROLL / 2, top: ROLL / 2 }}>
          <Box w={ROLL} look={look} />
        </N>
      </div>
    </N>
  );
}

const S = 50;
/** Клапан розгортки, що обертається навколо спільного ребра з батьківською гранню */
function Flap({ at, shut, delay, look, children }: { at: 'w' | 'e' | 'n' | 's'; shut: boolean; delay: number; look: Look; children?: ReactNode }) {
  const paint = usePaint();
  const a = shut ? 90 : 0;
  const pos = {
    // Відступи від внутрішнього краю рамки батьківської грані (1,5 px)
    w: { left: -S - 1.5, top: -1.5, transformOrigin: '100% 50%', transform: `rotateY(${a}deg)` },
    e: { left: S - 1.5, top: -1.5, transformOrigin: '0 50%', transform: `rotateY(${-a}deg)` },
    n: { left: -1.5, top: -S - 1.5, transformOrigin: '50% 100%', transform: `rotateX(${-a}deg)` },
    s: { left: -1.5, top: S - 1.5, transformOrigin: '50% 0', transform: `rotateX(${a}deg)` },
  }[at];
  return (
    <div className="f3" style={{ ...pos, width: S, height: S, transition: `transform .7s ${EASE} ${delay}ms`, ...paint(look) }}>
      {children}
    </div>
  );
}

/** Розгортка куба: shut — складений куб, інакше плоский хрестик */
export function Net({ shut }: { shut: boolean }) {
  const look = useLook('fill');
  const paint = usePaint();
  const d = (closing: number, opening: number) => (shut ? closing : opening);
  return (
    <div className="f3" style={{ left: -S / 2, top: -S / 2, width: S, height: S, ...paint(look) }}>
      <Flap at="w" shut={shut} delay={d(0, 260)} look={look} />
      <Flap at="e" shut={shut} delay={d(90, 260)} look={look} />
      <Flap at="s" shut={shut} delay={d(180, 260)} look={look} />
      <Flap at="n" shut={shut} delay={d(180, 260)} look={look}>
        <Flap at="n" shut={shut} delay={d(520, 0)} look={look} />
      </Flap>
    </div>
  );
}

/** Перемикач, що сам міняється кожні ms (не рухається з «зменшеним рухом») */
export function useBlink(ms: number) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setOn((v) => !v), ms);
    return () => clearInterval(id);
  }, [ms]);
  return on;
}

const CW = 104;
const CH = 62;
const CD = 80;
/** Картонна коробка з чотирма клапанами: відкрита ледь дихає, closed — клапани складаються */
export function Carton({ count, closed }: { count: number; closed: boolean }) {
  const look = useLook('fill');
  const paint = usePaint();
  const flap = (key: string, place: string, w: number, l: number, shut: number, delay: number) => (
    <N key={key} t={place}>
      <div
        className="f3"
        style={{ left: -w / 2, top: -l, width: w, height: l, transformOrigin: '50% 100%', transform: `rotateX(${closed ? shut : -34}deg)`, transition: `transform .42s ${EASE} ${closed ? delay : 0}ms` }}
      >
        <div className={`f3 inset-0 ${closed ? '' : 'om3-flap'}`} style={{ transformOrigin: '50% 100%', animationDelay: `${-delay * 4}ms`, ...paint(look) }} />
      </div>
    </N>
  );
  return (
    <>
      <N t={`translateY(${-CH / 2}px)`}>
        <Box w={CW} h={CH} d={CD} look={look} open />
      </N>
      {count > 0 && (
        <N key={count} className="om3-drop">
          <N t="translateY(-13px)">
            <Box w={26} look={look} hot />
          </N>
        </N>
      )}
      {flap('l', `translate3d(${-CW / 2}px, ${-CH}px, 0) rotateY(-90deg)`, CD, CW / 2 - 2, 92, 0)}
      {flap('r', `translate3d(${CW / 2}px, ${-CH}px, 0) rotateY(90deg)`, CD, CW / 2 - 2, 92, 70)}
      {flap('f', `translate3d(0, ${-CH}px, ${CD / 2}px)`, CW, CD / 2, 88, 170)}
      {flap('b', `translate3d(0, ${-CH}px, ${-CD / 2}px) rotateY(180deg)`, CW, CD / 2, 88, 230)}
    </>
  );
}

export const ua = (v: number) => v.toFixed(2).replace('.', ',');
const HIST = [47.9, 49.9, 48.5, 49.9, 49.9];
const NOW = 43.9;
const BW = 24;
const BG = 14;
const barH = (p: number) => (p - 30) * 5;
/**
 * Стовпчики історії ціни: кожен — ціна за день, останній — сьогодні (зафарбований).
 * Ціна впала — останній просідає нижче за всі попередні, а контур старої висоти лишається.
 */
export function Bars({ fallen, labels = true, mini }: { fallen: boolean; labels?: boolean; mini?: boolean }) {
  const line = useLook('line');
  const fill = useLook('fill');
  const c = useContext(PaintCtx);
  // Мала версія (значок): лише «учора» й «сьогодні», товсті стовпчики, без підлоги й контуру старої висоти
  const hist = mini ? HIST.slice(-2) : HIST;
  const bw = mini ? 44 : BW;
  const bg = mini ? 12 : BG;
  const H0 = barH(hist[hist.length - 1]);
  const span = hist.length * bw + (hist.length - 1) * bg;
  const x = (i: number) => -span / 2 + bw / 2 + i * (bw + bg);
  const lastX = x(hist.length - 1);
  return (
    <>
      {!mini && <Face w={span + 36} h={BW + 30} t="rotateX(90deg)" look={line} />}
      {hist.map((p, i) => {
        const last = i === hist.length - 1;
        const h = last && fallen ? barH(NOW) : barH(p);
        return (
          <N key={i} t={`translateX(${x(i)}px)`}>
            {last && fallen && !mini && (
              <N t={`translateY(${-H0 / 2}px)`}>
                <Box w={BW + 4} h={H0} d={BW + 4} look="line" />
              </N>
            )}
            <N t={`scaleY(${h / H0})`} style={{ transition: last ? 'transform .8s cubic-bezier(.4,1.7,.5,1)' : undefined }}>
              <N t={`translateY(${-H0 / 2}px)`}>
                <Box w={bw} h={H0} d={bw} look={last ? fill : line} hot={last && fallen} />
              </N>
            </N>
          </N>
        );
      })}
      {labels && (
        <>
          <N t={`translate3d(${lastX + BW / 2 + 12}px, ${-H0}px, 0)`}>
            <div className="absolute -translate-y-1/2 text-[14px] whitespace-nowrap tabular-nums transition-opacity" style={{ color: c.ink, opacity: fallen ? 0.55 : 1, textDecoration: fallen ? 'line-through' : undefined }}>
              {ua(HIST[HIST.length - 1])} ₴
            </div>
          </N>
          {fallen && (
            <N t={`translate3d(${lastX + BW / 2 + 12}px, ${-barH(NOW)}px, 0)`}>
              <div className="om3-pop absolute -translate-y-1/2 text-[15px] font-bold whitespace-nowrap tabular-nums" style={{ color: c.hot }}>
                {ua(NOW)} ₴ · −12 %
              </div>
            </N>
          )}
          <N t={`translate3d(${-span / 2}px, 22px, ${BW / 2 + 16}px)`}>
            <div className="absolute flex text-[11px] whitespace-nowrap opacity-70" style={{ color: c.ink, gap: BG, width: span }}>
              {['пн', 'вт', 'ср', 'чт', 'сьогодні'].map((d, i) => (
                <span key={d} className="text-center" style={{ width: i === HIST.length - 1 ? undefined : BW }}>
                  {d}
                </span>
              ))}
            </div>
          </N>
        </>
      )}
    </>
  );
}

/*
 * Дзига — важка симетрична дзига з нерухомим вістрям (дзига Лагранжа), кути Ейлера φ (прецесія), θ (нахил), ψ (власне обертання).
 * Ціле: I₁θ̈ = I₁φ̇²·sinθ·cosθ − I₃ω₃φ̇·sinθ + Mgl·sinθ, φ̇ = (p_φ − I₃ω₃·cosθ) / (I₁·sin²θ).
 * Тертя у вістрі повільно забирає ω₃ і p_φ. Поки ω₃² > 4MglI₁/I₃², дзига стійка й «спить»; нижче — нутація росте (опір повітря малий),
 * і вона падає, доки обідок не торкнеться підлоги (θ = 90° − atan(R/H)). Далі котиться по обідку без ковзання
 * (ψ̇ = −φ̇/cosθ), гальмує й зупиняється. Тінь — проєкція вершин на підлогу від світла згори-збоку.
 */
const TOP_R = 40;
const TOP_H = 64;
const I3 = 0.3 * TOP_R * TOP_R;
const I1 = 0.6 * ((TOP_R * TOP_R) / 4 + TOP_H * TOP_H);
const ARM = 0.75 * TOP_H;
const GRAV = 1500;
/** Тертя у вістрі, 1/с: з 150 рад/с дзига стає нестійкою приблизно за 4 с і падає на ~5-й секунді */
const WEAR = 0.25;
const SPIN0 = 150;
const TILT0 = 0.1;
const TH_C = Math.PI / 2 - Math.atan(TOP_R / TOP_H);
/** Видиме власне обертання повільніше за справжнє: 24 кадри на секунду справжнє не покажуть, буде стробоскоп */
const SHOW_SPIN = 0.05;
const LIGHT = { x: 0.45, z: 0.3 };
type V3 = [number, number, number];
const TOP_PTS: V3[] = [
  [0, 0, 0],
  ...Array.from({ length: 8 }, (_, k): V3 => {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    const r = TOP_R / Math.cos(Math.PI / 8);
    return [r * Math.cos(a), -TOP_H, r * Math.sin(a)];
  }),
  [0, -TOP_H - 16, 0],
  ...([-4.5, 4.5] as const).flatMap((x) => ([-4.5, 4.5] as const).map((z): V3 => [x, -114, z])),
];
const rotY = (a: number, [x, y, z]: V3): V3 => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const rotZ = (a: number, [x, y, z]: V3): V3 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
/** Опукла оболонка точок (монотонний ланцюг) */
function hull(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}

type TopState = { mode: 'spin' | 'lie' | 'rest' | 'lift'; th: number; thd: number; w3: number; pf: number; fd: number; phi: number; psi: number; t: number; th0: number; boost: number };
/** Найбільше власне обертання, рад/с: удари не розкручують дзигу безмежно */
const SPIN_MAX = 320;
/** Як швидко удар передає обертання, рад/с²: розгін за ~0,1 с, без ривка */
const WHIP_RATE = 800;
function spinUp(s: TopState) {
  s.mode = 'spin';
  s.th = TILT0;
  s.thd = 0;
  s.w3 = SPIN0;
  // Повільна прецесія стійкої дзиги: Ω = Mgl / (I₃ω₃)
  s.fd = (GRAV * ARM) / (I3 * SPIN0);
  s.pf = I1 * s.fd * Math.sin(s.th) ** 2 + I3 * s.w3 * Math.cos(s.th);
}
function stepTop(s: TopState, dt: number) {
  if (s.mode === 'spin') {
    if (s.boost > 0) {
      // Удар по дзизі — момент сили вздовж осі: росте ω₃, а з ним вертикальна складова моменту імпульсу
      const dw = Math.min(s.boost, WHIP_RATE * dt, SPIN_MAX - s.w3);
      s.w3 += Math.max(0, dw);
      s.pf += I3 * Math.max(0, dw) * Math.cos(s.th);
      s.boost = dw > 0 ? s.boost - dw : 0;
    }
    const sn = Math.sin(s.th);
    const cs = Math.cos(s.th);
    s.fd = (s.pf - I3 * s.w3 * cs) / (I1 * sn * sn);
    const thdd = (I1 * s.fd * s.fd * sn * cs - I3 * s.w3 * s.fd * sn + GRAV * ARM * sn) / I1 - 0.05 * s.thd;
    s.thd += thdd * dt;
    s.th += s.thd * dt;
    if (s.th < 0.01) {
      s.th = 0.01;
      s.thd = Math.abs(s.thd);
    }
    const wear = Math.exp(-WEAR * dt);
    s.w3 *= wear;
    s.pf *= wear;
    s.phi += s.fd * dt;
    s.psi += (s.w3 - s.fd * cs) * dt * SHOW_SPIN;
    if (s.th >= TH_C) {
      s.th = TH_C;
      if (s.thd > 0.35) s.thd *= -0.35;
      else {
        // Ліг на обідок: частина обертання йде в кочення, решта — в удар
        s.mode = 'lie';
        s.thd = 0;
        s.fd *= 0.5;
      }
    }
  } else if (s.mode === 'lie') {
    const brake = 1.1 * dt;
    s.fd = Math.abs(s.fd) <= brake ? 0 : s.fd - Math.sign(s.fd) * brake;
    s.phi += s.fd * dt;
    s.psi += (-s.fd / Math.cos(TH_C)) * dt;
    if (s.fd === 0) {
      s.mode = 'rest';
      s.t = 0;
    }
  } else if (s.mode === 'rest') {
    s.t += dt;
    if (s.t > 1.6) {
      s.mode = 'lift';
      s.t = 0;
      s.th0 = s.th;
    }
  } else {
    s.t += dt;
    const u = Math.min(1, s.t / 0.6);
    s.th = s.th0 + (TILT0 - s.th0) * (1 - (1 - u) ** 3);
    if (u >= 1) spinUp(s);
  }
}

/** Тап по дзизі: крутиться — розганяється; лежить — піднімається й закручується знову */
function whip(s: TopState) {
  if (s.mode === 'lie' || s.mode === 'rest') {
    s.mode = 'lift';
    s.t = 0;
    s.th0 = s.th;
  } else s.boost = Math.min(s.boost + 70, SPIN_MAX);
}

/**
 * Дзига: фізика вище. hit — кнопка поверх сцени; її натискання ловимо напряму, без стану React,
 * щоб розгін почався в тому самому кадрі й нічого не перемальовувалось.
 */
export function SpinTop({ hit }: { hit: RefObject<HTMLButtonElement | null> }) {
  const look = useLook('fill');
  const el = useRef<HTMLDivElement>(null);
  const shade = useRef<SVGPolygonElement>(null);
  const st = useRef<TopState>({ mode: 'spin', th: TILT0, thd: 0, w3: 0, pf: 0, fd: 0, phi: 0, psi: 0, t: 0, th0: 0, boost: 0 });
  useEffect(() => {
    spinUp(st.current);
    const btn = hit.current;
    if (!btn) return;
    const onDown = () => whip(st.current);
    // Клавіатура: Enter і пробіл дають click без вказівника
    const onKey = (e: MouseEvent) => {
      if (e.detail === 0) whip(st.current);
    };
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('click', onKey);
    return () => {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('click', onKey);
    };
  }, [hit]);
  useEffect(() => {
    const node = el.current;
    const poly = shade.current;
    if (!node || !poly) return;
    const draw = () => {
      const s = st.current;
      node.style.transform = `rotateY(${s.phi}rad) rotateZ(${s.th}rad) rotateY(${s.psi}rad)`;
      const flat = TOP_PTS.map((p): [number, number] => {
        const [x, y, z] = rotY(s.phi, rotZ(s.th, rotY(s.psi, p)));
        return [x - y * LIGHT.x, z - y * LIGHT.z];
      });
      poly.setAttribute('points', hull(flat).map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`).join(' '));
    };
    if (reduced()) {
      draw();
      return;
    }
    let id = 0;
    let last = 0;
    const tick = (now: number) => {
      // Справжній час, навіть коли кадрів мало: довгий проміжок ділимо на кроки по 1/240 с
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
      last = now;
      const n = Math.max(1, Math.round(dt * 240));
      for (let i = 0; i < n; i++) stepTop(st.current, dt / n);
      draw();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <>
      <svg className="absolute overflow-visible" width={1} height={1} style={{ left: 0, top: 0, transform: 'rotateX(90deg)', filter: 'blur(1.5px)' }} aria-hidden>
        <polygon ref={shade} fill="rgba(0,0,40,.2)" />
      </svg>
      <div ref={el} className="p3">
        <N t="translateY(-64px) rotateX(180deg)">
          <Cone n={8} r={40} h={64} look={look} />
        </N>
        <N t="translateY(-64px)">
          <Cone n={8} r={40} h={16} look={look} />
        </N>
        <N t="translateY(-96px)">
          <Box w={9} h={36} d={9} look={look} hot />
        </N>
      </div>
    </>
  );
}

// ——— Сцени сторінок: кобальт на білому ———

/** Місце під сцену: стилі тіл і перспектива */
function Scene({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div aria-hidden className={`om-shapes relative ${className}`} style={{ perspective: 800 }}>
      <style href="om-shapes" precedence="default">
        {CSS}
      </style>
      <PaintCtx.Provider value={ON_WHITE}>{children}</PaintCtx.Provider>
    </div>
  );
}

/** Порожній пошук: розгортка куба складається й розкладається */
export function EmptySearchScene() {
  const shut = useBlink(2600);
  return (
    <Scene className="h-56">
      <Stage y={128} k={0.9} view="rotateX(56deg) rotateZ(-30deg)">
        <Net shut={shut} />
      </Stage>
    </Scene>
  );
}

/** Порожнє обране чи історія: відкрита коробка ледь дихає клапанами */
export function EmptyBoxScene() {
  return (
    <Scene className="h-56">
      <Stage y={170} k={0.95} view="rotateX(-26deg) rotateY(-32deg)">
        <Carton count={0} closed={false} />
      </Stage>
    </Scene>
  );
}

/** Ще нічого не подешевшало: сьогоднішній стовпчик ціни просідає нижче за попередні дні */
export function PriceDropScene() {
  const fallen = useBlink(2600);
  return (
    <Scene className="h-48">
      <Stage y={160} k={0.95} view="rotateX(-16deg) rotateY(-28deg)">
        <Bars fallen={fallen} labels={false} />
      </Stage>
    </Scene>
  );
}

/** 404: дзига з фізикою; тап розкручує, лежачу — піднімає */
export function SpinTopScene({ label }: { label: string }) {
  const hit = useRef<HTMLButtonElement>(null);
  return (
    <div className="relative">
      <Scene className="h-80">
        <Stage y={260} k={1.1} view="rotateX(-14deg)">
          <SpinTop hit={hit} />
        </Stage>
      </Scene>
      <button ref={hit} type="button" aria-label={label} className="absolute inset-0 cursor-pointer touch-manipulation" />
    </div>
  );
}

/** Кубик, що котиться, — у рядку «ціни оновлено» */
export function RollingCube() {
  return (
    <Scene className="size-6 shrink-0 overflow-hidden">
      <Stage y={20} k={0.22} view="rotateX(-24deg) rotateY(-34deg)">
        <Roller />
      </Stage>
    </Scene>
  );
}
