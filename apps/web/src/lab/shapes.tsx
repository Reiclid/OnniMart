'use client';

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { medeoSans } from './fonts';

/**
 * 3D-фігури (09.12): прості тіла — куб, піраміда, октаедр, дзига — на чистому CSS 3D, без бібліотек.
 * Кожна фігура щось означає в OnniMart: пакування, рейтинг цін, оновлення, порожнечу.
 * На кобальті — одна фарба або лише контур, як планети з концепту «креслення»;
 * у самому інтерфейсі (біле тло) ті самі тіла фарбуються кобальтом — див. «Куди це стає».
 */

const GROUND = '#0a4bff';
const INK = '#f4f1e6';
const HOT = '#ff5b1f';
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const SPRING = 'cubic-bezier(.3,1.5,.5,1)';
const ROLL = 56;
const GAP = 84;

const CSS = `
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
.om3-fall { animation: om3-fall .8s .15s both; }
@keyframes om3-fall {
  0% { transform: translateY(-${GAP}px); animation-timing-function: cubic-bezier(.5,0,1,1); }
  55% { transform: translateY(0); animation-timing-function: ease-out; }
  72% { transform: translateY(-12px); animation-timing-function: ease-in; }
  100% { transform: translateY(0); }
}
.om3-door-l { animation: om3-door-l 1.3s both; }
.om3-door-r { animation: om3-door-r 1.3s both; }
@keyframes om3-door-l { 0% { transform: rotateZ(0); } 14%, 55% { transform: rotateZ(80deg); } 100% { transform: rotateZ(0); } }
@keyframes om3-door-r { 0% { transform: rotateZ(0); } 14%, 55% { transform: rotateZ(-80deg); } 100% { transform: rotateZ(0); } }
.om3-pop { animation: om3-pop .4s .55s ${SPRING} both; }
@keyframes om3-pop { from { opacity: 0; transform: translateY(6px) scale(.9); } }
.om3-toast { animation: om3-toast 3.6s ${EASE} both; }
@keyframes om3-toast { 0% { transform: translateY(-130%); } 12%, 86% { transform: translateY(0); } 100% { transform: translateY(-130%); } }

@media (prefers-reduced-motion: reduce) {
  .om-shapes *, .om-shapes *::before { transition-duration: 0s !important; transition-delay: 0s !important; animation: none !important; }
}
`;

type Look = 'fill' | 'line';
type Mode = 'auto' | Look;
const ModeCtx = createContext<Mode>('auto');
/** Задумана фарба фігури, якщо зверху не вибрано «усе фарбою» чи «усе контуром» */
const useLook = (pref: Look): Look => {
  const mode = useContext(ModeCtx);
  return mode === 'auto' ? pref : mode;
};

/** Кольори тіл: на кобальтовій плитці — крейда, в інтерфейсі (біле тло) — кобальт */
type Colors = { edge: string; ink: string; hot: string };
const ON_BLUE: Colors = { edge: GROUND, ink: INK, hot: HOT };
const ON_WHITE: Colors = { edge: '#ffffff', ink: GROUND, hot: HOT };
const PaintCtx = createContext<Colors>(ON_BLUE);
const usePaint = () => {
  const c = useContext(PaintCtx);
  return (look: Look, hot?: boolean): CSSProperties =>
    look === 'fill' ? { background: hot ? c.hot : c.ink, border: `1.5px solid ${c.edge}`, color: c.edge } : { background: 'transparent', border: `1.5px solid ${hot ? c.hot : c.ink}`, color: c.ink };
};

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Точка в просторі: усе всередині лишається 3D */
function N({ t, className = '', style, children }: { t?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`p3 ${className}`} style={{ transform: t, ...style }}>
      {children}
    </div>
  );
}

/** Сцена в точці (x, y) батька з перспективою; k — масштаб, view — нахил камери */
function Stage({ x = '50%', y, k = 1, view, children }: { x?: number | string; y: number; k?: number; view: string; children: ReactNode }) {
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
function Box({ w, h = w, d = w, look, hot, open, front }: { w: number; h?: number; d?: number; look: Look; hot?: boolean; open?: boolean; front?: ReactNode }) {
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
function Cone({ n = 4, r, h, look, hot }: { n?: number; r: number; h: number; look: Look; hot?: boolean }) {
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

const Pyramid = ({ a, h, look }: { a: number; h: number; look: Look }) => <Cone r={a / 2} h={h} look={look} />;

/** Октаедр: дві піраміди основами докупи, центр у точці */
function Octa({ a, h, look }: { a: number; h: number; look: Look }) {
  return (
    <div className="p3">
      <Pyramid a={a} h={h} look={look} />
      <N t="scaleY(-1)">
        <Pyramid a={a} h={h} look={look} />
      </N>
    </div>
  );
}

// ——— Тіла сцен: однакові на плитці й у макетах екранів ———

const PACKS = [
  { v: 0.5, label: '0,5 л', price: 32.9 },
  { v: 1, label: '1 л', price: 49.9 },
  { v: 2, label: '2 л', price: 79.9 },
];
const PER = PACKS.map((p) => p.price / p.v);
const BEST = PER.indexOf(Math.min(...PER));

/** Стопка пакувань: розмір — об'єм; вибране піднімається й зафарбовується */
function Packs({ sel }: { sel: number }) {
  const fill = useLook('fill');
  const line = useLook('line');
  const xs = [-112, -4, 116];
  return PACKS.map((pk, i) => {
    const w = 50 * Math.cbrt(pk.v);
    const h = w * 1.5;
    const on = i === sel;
    const k = on ? 1.1 : 1;
    return (
      <N key={pk.label} t={`translate3d(${xs[i]}px, ${on ? -20 : 0}px, 0) rotateY(${on ? -22 : 0}deg) scale3d(${k}, ${k}, ${k})`} style={{ transition: `transform .6s ${SPRING}` }}>
        <N t={`translateY(${-h / 2}px)`}>
          <Box w={w} h={h} d={w * 0.8} look={on ? fill : line} hot={on && i === BEST} />
        </N>
      </N>
    );
  });
}

const CHAINS = ['Сільпо', 'NOVUS', 'METRO'];
const STEPS = [
  { x: 0, h: 92 },
  { x: -90, h: 62 },
  { x: 90, h: 38 },
];
const rankOf = (prices: number[]) => CHAINS.map((_, i) => i).sort((a, b) => prices[a] - prices[b]);
/** Нові ціни, щоб першою стала інша мережа і без однакових */
const reshuffle = (prices: number[]) => {
  const first = rankOf(prices)[0];
  for (let k = 0; k < 30; k++) {
    const next = prices.map(() => Math.round((43 + Math.random() * 9) * 10) / 10 - 0.01);
    if (new Set(next).size === next.length && rankOf(next)[0] !== first) return next;
  }
  return prices;
};

/** Сходинки-піраміда: найдешевша мережа на верхівці */
function Steps({ prices, labels = true }: { prices: number[]; labels?: boolean }) {
  const line = useLook('line');
  const fill = useLook('fill');
  const order = rankOf(prices);
  return (
    <>
      {STEPS.map((s, i) => (
        <N key={i} t={`translate3d(${s.x}px, ${-s.h / 2}px, 0)`}>
          <Box w={88} h={s.h} d={78} look={line} front={<span className="text-[13px] font-semibold tabular-nums">{i + 1}</span>} />
        </N>
      ))}
      {CHAINS.map((c, i) => {
        const r = order.indexOf(i);
        const s = STEPS[r];
        return (
          <N key={c} t={`translate3d(${s.x}px, ${-s.h - 17}px, 0)`} style={{ transition: `transform .7s ${SPRING}` }}>
            <Box w={34} look={fill} hot={r === 0} />
            {labels && (
              <N t="translateY(-30px)">
                <div className="absolute -translate-x-1/2 -translate-y-full text-[12px] font-semibold whitespace-nowrap">{c}</div>
              </N>
            )}
          </N>
        );
      })}
    </>
  );
}

/** Куб, що котиться по стрічці; onRoll — після кожного перекату */
function Roller({ onRoll }: { onRoll: () => void }) {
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
function Net({ shut }: { shut: boolean }) {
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
function useBlink(ms: number) {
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
function Carton({ count, closed }: { count: number; closed: boolean }) {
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

/** Коробка для збереженого: add кладе товар і на мить закриває клапани */
function useCarton() {
  const [count, setCount] = useState(0);
  const [closed, setClosed] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const add = () => {
    timers.current.forEach(clearTimeout);
    setClosed(false);
    setCount((v) => v + 1);
    timers.current = [setTimeout(() => setClosed(true), 480), setTimeout(() => setClosed(false), 1600)];
  };
  return { count, closed, add };
}

const PW = 130;
const PD = 80;
/** Ціна провалюється: кубик стоїть на «полиці» старої ціни, люк відчиняється — і він падає на нову */
function Trapdoor({ fallen, n, labels = true }: { fallen: boolean; n: number; labels?: boolean }) {
  const look = useLook('fill');
  const line = useLook('line');
  const c = useContext(PaintCtx);
  const C = 36;
  return (
    <>
      <Face w={PW} h={PD} t="rotateX(90deg)" look={line} />
      <N t={`translate3d(${-PW / 2}px, ${-GAP}px, 0)`}>
        <N key={`l${n}`} className={fallen ? 'om3-door-l' : ''}>
          <Face w={PW / 2} h={PD} t={`translateX(${PW / 4}px) rotateX(90deg)`} look={line} />
        </N>
      </N>
      <N t={`translate3d(${PW / 2}px, ${-GAP}px, 0)`}>
        <N key={`r${n}`} className={fallen ? 'om3-door-r' : ''}>
          <Face w={PW / 2} h={PD} t={`translateX(${-PW / 4}px) rotateX(90deg)`} look={line} />
        </N>
      </N>
      <N key={`c${n}`} className={fallen ? 'om3-fall' : ''} t={fallen ? undefined : `translateY(${-GAP}px)`}>
        <N t={`translateY(${-C / 2}px)`}>
          <Box w={C} look={look} hot={fallen} front={<span className="text-[15px] font-bold">₴</span>} />
        </N>
      </N>
      {labels && (
        <>
          <N t={`translate3d(${PW / 2 + 14}px, ${-GAP}px, 0)`}>
            <div className="absolute -translate-y-1/2 text-[14px] whitespace-nowrap tabular-nums transition-opacity" style={{ color: c.ink, opacity: fallen ? 0.55 : 1, textDecoration: fallen ? 'line-through' : undefined }}>
              49,90 ₴
            </div>
          </N>
          <N t={`translate3d(${PW / 2 + 14}px, 0, 0)`}>
            {fallen && (
              <div key={n} className="om3-pop absolute -translate-y-1/2 text-[14px] font-bold whitespace-nowrap tabular-nums" style={{ color: c.hot }}>
                43,90 ₴
              </div>
            )}
          </N>
        </>
      )}
    </>
  );
}

/** Дзига: крутиться, сповільнюється, хитається дедалі ширше й падає; kick — закрутити знову */
function SpinTop({ kick }: { kick: number }) {
  const look = useLook('fill');
  const el = useRef<HTMLDivElement>(null);
  const st = useRef({ w: 24, s: 0, p: 0, pv: 1.5, tilt: 4, rest: 0 });
  useEffect(() => {
    const t = st.current;
    t.w = 24;
    t.pv = 1.5;
    t.rest = 0;
  }, [kick]);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (reduced()) {
      node.style.transform = 'rotateZ(8deg)';
      return;
    }
    let id = 0;
    const tick = () => {
      const t = st.current;
      const up = t.w > 3;
      t.w *= up ? 0.9965 : 0.93;
      const slow = Math.min(1, 1 - t.w / 24);
      t.pv = up ? 1.5 + slow * 7 : t.pv * 0.975;
      t.s += t.w;
      t.p += t.pv;
      t.tilt += ((up ? 4 + slow * slow * 24 : 74) - t.tilt) * (up ? 0.04 : 0.08);
      if (!up && t.pv < 0.05 && ++t.rest > 150) {
        t.w = 24;
        t.pv = 1.5;
        t.rest = 0;
      }
      node.style.transform = `rotateY(${t.p}deg) rotateZ(${t.tilt}deg) rotateY(${t.s - t.p}deg)`;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <>
      <div className="f3 rounded-full" style={{ left: -46, top: -46, width: 92, height: 92, background: 'rgba(0,0,40,.16)', transform: 'rotateX(90deg)' }} />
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

const FLOAT: { x: number; y: number; z: number; k: number; kind: 'box' | 'pyr' | 'oct' | 'col' }[] = [
  { x: -120, y: 90, z: -220, k: 0.2, kind: 'box' },
  { x: 125, y: 170, z: -90, k: 0.45, kind: 'pyr' },
  { x: -70, y: 330, z: 0, k: 0.7, kind: 'oct' },
  { x: 140, y: 460, z: -160, k: 0.3, kind: 'col' },
  { x: -140, y: 600, z: -60, k: 0.55, kind: 'pyr' },
  { x: 90, y: 760, z: -230, k: 0.2, kind: 'box' },
];

/** Тіла на різній глибині; y — прокрутка */
function Floaters({ y, x = '50%' }: { y: number; x?: string }) {
  const look = useLook('line');
  return FLOAT.map((f, i) => (
    <N key={i} style={{ left: x }} t={`translate3d(${f.x}px, ${f.y - y * f.k}px, ${f.z}px) rotateX(-18deg)`}>
      <N className="om3-spin-slow" style={{ animationDelay: `${-i * 4}s` }}>
        {f.kind === 'box' && <Box w={46} look={look} />}
        {f.kind === 'col' && <Box w={28} h={96} d={28} look={look} />}
        {f.kind === 'pyr' && (
          <N t="translateY(26px)">
            <Pyramid a={52} h={52} look={look} />
          </N>
        )}
        {f.kind === 'oct' && <Octa a={56} h={46} look={look} />}
      </N>
    </N>
  ));
}

// ——— Плитки на кобальті ———

function Tile({ n, name, what, children, onPointerMove }: { n: number; name: string; what: string; children: ReactNode; onPointerMove?: (e: ReactPointerEvent<HTMLDivElement>) => void }) {
  return (
    <div className="w-[400px] space-y-2">
      <div className="flex items-baseline gap-2 text-[15px] font-semibold">
        <span className="text-[#767676] tabular-nums">{n}</span>
        {name}
      </div>
      <div className="h-10 text-[12px] leading-snug text-[#767676]">{what}</div>
      <div className="relative h-[400px] overflow-hidden select-none" style={{ background: GROUND, color: INK, perspective: '900px' }} onPointerMove={onPointerMove}>
        {children}
      </div>
    </div>
  );
}

const btn = (on: boolean): CSSProperties => (on ? { background: INK, color: GROUND, border: `1.5px solid ${INK}` } : { background: 'transparent', color: INK, border: `1.5px solid ${INK}` });
const ua = (v: number) => v.toFixed(2).replace('.', ',');

function VariantsTile() {
  const [sel, setSel] = useState(1);
  const p = PACKS[sel];
  return (
    <Tile n={1} name="Картка товару · варіанти" what="Стопка кубів: розмір — об'єм. Вибраний піднімається, щоб було видно: більше пакування — дешевше за літр.">
      <Stage y={210} view="rotateX(-18deg) rotateY(-26deg)">
        <Packs sel={sel} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-5">
        <div className="flex items-baseline justify-between text-[14px]">
          <span>Coca-Cola · {p.label}</span>
          <span className="font-semibold tabular-nums">{ua(p.price)} ₴</span>
        </div>
        <div className="flex items-baseline justify-between text-[12px] opacity-80">
          <span>{sel === BEST ? 'найвигідніше за літр' : `за літр дорожче на ${ua(PER[sel] - PER[BEST])} ₴`}</span>
          <span className="tabular-nums">{ua(PER[sel])} ₴/л</span>
        </div>
        <div className="grid grid-cols-3 gap-2" data-no-pan>
          {PACKS.map((pk, i) => (
            <button key={pk.label} type="button" onClick={() => setSel(i)} className="h-9 text-[14px] font-semibold transition-colors" style={btn(i === sel)}>
              {pk.label}
            </button>
          ))}
        </div>
      </div>
    </Tile>
  );
}

function PodiumTile() {
  const [prices, setPrices] = useState([49.9, 47.5, 45.9]);
  return (
    <Tile n={2} name="Порівняння цін у мережах" what="Пірамідка зі сходинок. Найдешевша мережа вистрибує на верхівку, решта осідає нижче.">
      <Stage y={236} view="rotateX(-20deg) rotateY(-24deg)">
        <Steps prices={prices} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-2 p-5">
        <div className="space-y-1 text-[13px]">
          {rankOf(prices).map((c, r) => (
            <div key={CHAINS[c]} className="flex justify-between">
              <span>
                <span className="inline-block w-5 tabular-nums opacity-70">{r + 1}</span>
                {CHAINS[c]}
              </span>
              <span className="tabular-nums">{ua(prices[c])} ₴</span>
            </div>
          ))}
        </div>
        <button type="button" data-no-pan onClick={() => setPrices(reshuffle(prices))} className="h-9 w-full text-[14px] font-semibold" style={btn(false)}>
          Нові ціни
        </button>
      </div>
    </Tile>
  );
}

function RollingTile() {
  const [n, setN] = useState(0);
  const done = n % 4;
  return (
    <Tile n={3} name="Завантаження й оновлення цін" what="Куб перекочується з грані на грань. Кожен перекат — одна мережа оновилась: видно, що не зависло.">
      <Stage y={200} view="rotateX(-24deg) rotateY(-34deg)">
        <Roller onRoll={() => setN((v) => v + 1)} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-1 p-5 text-[13px]">
        {CHAINS.map((c, i) => (
          <div key={c} className="flex justify-between">
            <span>{c}</span>
            <span className="transition-opacity" style={{ opacity: i <= done ? 1 : 0.45 }}>
              {i < done ? 'оновлено' : i === done ? 'оновлюю…' : 'у черзі'}
            </span>
          </div>
        ))}
        <div className="pt-2 text-[12px] opacity-80">{done === 3 ? 'Усе свіже · 08:40' : `Оновлено ${done} з 3`}</div>
      </div>
    </Tile>
  );
}

function UnfoldTile() {
  const shut = useBlink(2600);
  const [tilt, setTilt] = useState(0);
  return (
    <Tile
      n={4}
      name="Порожній пошук"
      what="Куб розкладається в плоску розгортку й складається назад: «коробки немає». Нахиляється за курсором."
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt(((e.clientX - r.left) / r.width - 0.5) * 50);
      }}
    >
      <div className="absolute inset-x-5 top-5 flex h-10 items-center border px-3 text-[14px]" style={{ borderColor: INK }}>
        кокосове молоко 0,5 л
      </div>
      <Stage y={205} view={`rotateX(56deg) rotateZ(${-30 + tilt}deg)`}>
        <Net shut={shut} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-1 p-5">
        <div className="text-[20px]" data-accent>
          Нічого не знайшли
        </div>
        <div className="text-[13px] opacity-80">Спробуйте коротше: «кокос» або «молоко 0,5»</div>
      </div>
    </Tile>
  );
}

function CartonTile() {
  const { count, closed, add } = useCarton();
  return (
    <Tile n={5} name="Порожнє «Збережене»" what="Картонна коробка з клапанами, що ледь дихають. Після ♡ товар падає всередину, клапани складаються й знову відкриваються.">
      <Stage y={250} view="rotateX(-26deg) rotateY(-32deg)">
        <Carton count={count} closed={closed} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-5">
        <div className="flex justify-between text-[13px]">
          <span>{count ? 'Збережено' : 'Тут поки порожньо'}</span>
          <span className="tabular-nums">у списку: {count}</span>
        </div>
        <button type="button" data-no-pan onClick={add} className="h-9 w-full text-[14px] font-semibold" style={btn(false)}>
          ♡ Зберегти товар
        </button>
      </div>
    </Tile>
  );
}

/** Люк: fallen — кубик провалився; replay — ще раз із самого верху */
function useDrop() {
  const [state, setState] = useState({ fallen: false, n: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const play = () => {
    clearTimeout(timer.current);
    if (!state.fallen) return setState((s) => ({ fallen: true, n: s.n + 1 }));
    setState((s) => ({ ...s, fallen: false }));
    timer.current = setTimeout(() => setState((s) => ({ fallen: true, n: s.n + 1 })), 450);
  };
  return { ...state, play };
}

function DropTile() {
  const { fallen, n, play } = useDrop();
  return (
    <Tile n={6} name="Сповіщення про знижку" what="Кубик стоїть на «полиці» старої ціни. Ціна впала — полиця відчиняється, і він провалюється на нову, нижчу.">
      <Stage x="44%" y={226} view="rotateX(-20deg) rotateY(-28deg)">
        <Trapdoor fallen={fallen} n={n} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-5">
        <div className="flex justify-between text-[13px]">
          <span>METRO · Coca-Cola 1 л</span>
          <span className="tabular-nums transition-opacity" style={{ opacity: fallen ? 1 : 0 }}>
            −12 %
          </span>
        </div>
        <button type="button" data-no-pan onClick={play} className="h-9 w-full text-[14px] font-semibold" style={btn(false)}>
          {fallen ? 'Ще раз' : 'Ціна впала'}
        </button>
      </div>
    </Tile>
  );
}

function DepthTile() {
  const [y, setY] = useState(0);
  return (
    <Tile n={7} name="Головна на десктопі · тло" what="Куб, піраміда, октаедр і стовпчик на різній глибині ледь пливуть при прокрутці. Прокрутіть плитку колесом.">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <Floaters y={y} />
      </div>
      <div className="om-noscroll absolute inset-0 overflow-y-auto" data-wheel data-no-pan onScroll={(e) => setY(e.currentTarget.scrollTop)}>
        <div className="space-y-4 p-5 pb-16">
          <div className="text-[22px] leading-tight" data-accent>
            Найвигідніше в кількох мережах
          </div>
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-[120px] border backdrop-blur-[2px]" style={{ borderColor: 'rgba(244,241,230,.35)', background: 'rgba(10,75,255,.55)' }}>
                <div className="p-2 text-[12px] tabular-nums opacity-80">{ua(29.9 + i * 7.5)} ₴</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Tile>
  );
}

function TopTile() {
  const [kick, setKick] = useState(0);
  return (
    <Tile n={8} name="Сторінка 404 · дзига" what="Дзига крутиться, сповільнюється, хитається дедалі ширше й падає. Клацніть — закрутиться знову.">
      <div className="absolute inset-x-5 top-5 space-y-1">
        <div className="text-[44px] leading-none tabular-nums" data-accent>
          404
        </div>
        <div className="text-[13px] opacity-80">Такої сторінки немає — а дзига ще крутиться.</div>
      </div>
      <Stage y={318} view="rotateX(-14deg)">
        <SpinTop kick={kick} />
      </Stage>
      <button type="button" data-no-pan aria-label="Закрутити дзигу" onClick={() => setKick((v) => v + 1)} className="absolute inset-x-0 top-[110px] bottom-0 cursor-pointer" />
    </Tile>
  );
}

// ——— Куди це стає: ті самі тіла в каркасах екранів (біле тло, кобальт) ———

const Ph = ({ h, className = '' }: { h: number; className?: string }) => <div className={`bg-[#eef0f4] ${className}`} style={{ height: h }} />;
const D3 = ({ h, className = '', children }: { h: number; className?: string; children: ReactNode }) => (
  <div className={`relative ${className}`} style={{ height: h, perspective: '800px' }}>
    {children}
  </div>
);
const Logo = () => (
  <span className="text-[18px]" data-accent>
    OnniMart
  </span>
);

function Mock({ title, where, wide, children }: { title: string; where: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`${wide ? 'w-[1000px]' : 'w-[340px]'} space-y-2`}>
      <div className="text-[15px] font-semibold">{title}</div>
      <div className="h-[66px] text-[12px] leading-snug text-[#767676]">{where}</div>
      <div className={`relative ${wide ? 'h-[560px]' : 'h-[660px]'} overflow-hidden bg-white text-[#111] shadow-[0_0_0_1px_#cfcfcf]`}>
        <PaintCtx.Provider value={ON_WHITE}>{children}</PaintCtx.Provider>
      </div>
    </div>
  );
}

function MockProduct() {
  const [sel, setSel] = useState(1);
  const [prices, setPrices] = useState([49.9, 47.5, 45.9]);
  return (
    <Mock title="Картка товару" where="Куби — над вибором об'єму, близько 60 px заввишки; рухаються лише при перемиканні. Сходинки — ліворуч від списку цін у мережах; при оновленні цін лідер перестрибує.">
      <div className="flex h-12 items-center justify-between border-b border-[#e6e6e6] px-4 text-[18px]">
        <span>←</span>
        <span>♡</span>
      </div>
      <div className="space-y-3 px-4 pt-3">
        <Ph h={120} />
        <div>
          <div className="text-[19px] leading-tight" data-accent>
            Coca-Cola, {PACKS[sel].label}
          </div>
          <div className="text-[12px] text-[#767676]">Напій безалкогольний сильногазований</div>
        </div>
        <div className="text-[12px] font-semibold text-[#767676]">Об’єм</div>
        <D3 h={96}>
          <Stage y={88} k={0.5} view="rotateX(-18deg) rotateY(-26deg)">
            <Packs sel={sel} />
          </Stage>
        </D3>
        <div className="grid grid-cols-3 gap-2" data-no-pan>
          {PACKS.map((pk, i) => (
            <button key={pk.label} type="button" onClick={() => setSel(i)} className={`h-9 border text-[13px] ${i === sel ? 'border-[#0a4bff] font-semibold text-[#0a4bff]' : 'border-[#cfcfcf]'}`}>
              {pk.label}
              <span className="block text-[10px] text-[#767676] tabular-nums">{ua(PER[i])} ₴/л</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[12px] font-semibold text-[#767676]">Ціни в мережах</span>
          <button type="button" data-no-pan onClick={() => setPrices(reshuffle(prices))} className="text-[12px] text-[#0a4bff]">
            оновити ↻
          </button>
        </div>
        <div className="flex gap-3">
          <D3 h={110} className="w-[130px] shrink-0">
            <Stage y={100} k={0.5} view="rotateX(-20deg) rotateY(-24deg)">
              <Steps prices={prices} labels={false} />
            </Stage>
          </D3>
          <div className="flex-1 space-y-1.5 pt-2 text-[13px]">
            {rankOf(prices).map((c, r) => (
              <div key={CHAINS[c]} className="flex justify-between">
                <span className={r === 0 ? 'font-semibold' : ''}>{CHAINS[c]}</span>
                <span className={`tabular-nums ${r === 0 ? 'font-semibold text-[#ff5b1f]' : ''}`}>{ua(prices[c])} ₴</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Mock>
  );
}

function MockHome() {
  const [n, setN] = useState(0);
  const [toast, setToast] = useState(0);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setToast((v) => v + 1), 6000);
    return () => clearInterval(id);
  }, []);
  const done = n % 4;
  return (
    <Mock title="Головна" where="Кубик 14 px замість годинника в рядку оновлення: котиться, поки приходять ціни. Знижка — сповіщення згори: у значку кубик провалюється крізь стару ціну (кожні 6 с для показу).">
      <div className="flex h-12 items-center justify-between px-4">
        <Logo />
        <span className="flex gap-2">
          <Ph h={28} className="w-14" />
          <Ph h={28} className="w-12" />
        </span>
      </div>
      <div className="space-y-4 px-4">
        <div className="flex h-11 items-center border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">Пошук товару або бренду</div>
        <div className="flex h-10 items-center gap-3 bg-[#f3f4f7] px-3 text-[12px]">
          <D3 h={24} className="w-6 shrink-0 overflow-hidden">
            <Stage y={20} k={0.22} view="rotateX(-24deg) rotateY(-34deg)">
              <Roller onRoll={() => setN((v) => v + 1)} />
            </Stage>
          </D3>
          <span className="tabular-nums">{done === 3 ? 'Ціни 14 мереж · оновлено о 08:40' : `Оновлюю ціни · ${CHAINS[done]}…`}</span>
        </div>
        <div className="text-[19px]" data-accent>
          Найвигідніше
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <Ph h={130} />
              <Ph h={10} className="w-3/4" />
              <Ph h={10} className="w-1/2" />
            </div>
          ))}
        </div>
      </div>
      {toast > 0 && (
        <div key={toast} className="om3-toast absolute inset-x-3 top-3 flex items-center gap-3 bg-white p-2 shadow-[0_6px_24px_rgba(0,0,0,.16)]">
          <D3 h={52} className="w-[56px] shrink-0 overflow-hidden bg-[#f3f4f7]">
            <Stage x={24} y={44} k={0.26} view="rotateX(-20deg) rotateY(-28deg)">
              <Trapdoor fallen n={toast} labels={false} />
            </Stage>
          </D3>
          <div className="min-w-0 text-[13px] leading-tight">
            <div className="font-semibold">METRO · Coca-Cola 1 л</div>
            <div className="tabular-nums">
              <s className="text-[#8a8a8a]">49,90</s> → <b className="text-[#ff5b1f]">43,90 ₴</b> · −12 %
            </div>
          </div>
        </div>
      )}
    </Mock>
  );
}

function MockSearch() {
  const shut = useBlink(2600);
  return (
    <Mock title="Пошук без результатів" where="Розгортка близько 80 px замість порожнього місця, над підказками. Складається й розкладається сама; на телефоні нахиляється від гіроскопа.">
      <div className="flex gap-2 px-4 pt-4">
        <div className="flex h-11 flex-1 items-center border border-[#0a4bff] px-3 text-[14px]">кокосове молоко 0,5 л</div>
        <span className="self-center text-[14px] font-semibold">Скасувати</span>
      </div>
      <D3 h={230}>
        <Stage y={128} k={0.9} view="rotateX(56deg) rotateZ(-30deg)">
          <Net shut={shut} />
        </Stage>
      </D3>
      <div className="space-y-2 px-4 text-center">
        <div className="text-[20px]" data-accent>
          Нічого не знайшли
        </div>
        <div className="text-[13px] text-[#767676]">Спробуйте коротше або інакше</div>
        <div className="flex flex-wrap justify-center gap-2 pt-2 text-[13px]">
          {['кокос', 'молоко 0,5', 'кокосові вершки'].map((t) => (
            <span key={t} className="border border-[#cfcfcf] px-2.5 py-1">
              {t}
            </span>
          ))}
        </div>
      </div>
    </Mock>
  );
}

function MockSaved() {
  const { count, closed, add } = useCarton();
  return (
    <Mock title="Збережене, коли порожньо" where="Коробка на місці порожнього списку. ♡ на будь-якому товарі кладе його сюди — тут для показу кнопка внизу. З першим товаром коробка зникає, лишається список.">
      <div className="space-y-3 px-4 pt-4">
        <div className="text-[22px]" data-accent>
          Збережене
        </div>
        <div className="flex gap-4 border-b border-[#e6e6e6] text-[14px]">
          <span className="border-b-2 border-[#0a4bff] pb-2 font-semibold">Товари</span>
          <span className="pb-2 text-[#767676]">Мережі</span>
        </div>
      </div>
      <D3 h={260}>
        <Stage y={190} k={0.95} view="rotateX(-26deg) rotateY(-32deg)">
          <Carton count={count} closed={closed} />
        </Stage>
      </D3>
      <div className="space-y-3 px-4 text-center">
        <div className="text-[18px]" data-accent>
          {count ? `У коробці: ${count}` : 'Тут поки порожньо'}
        </div>
        <div className="text-[13px] text-[#767676]">Тисніть ♡ на товарі — він ляже сюди, і ми скажемо, коли ціна впаде.</div>
        <button type="button" data-no-pan onClick={add} className="h-11 w-full bg-[#0a4bff] text-[14px] font-semibold text-white">
          ♡ Зберегти товар (показ)
        </button>
      </div>
    </Mock>
  );
}

function Mock404() {
  const [kick, setKick] = useState(0);
  return (
    <Mock title="404 і «немає зв'язку»" where="Дзига на весь перший екран — єдине місце, де 3D велике. Крутиться, падає, клацання закручує знову. Той самий екран — коли зник інтернет.">
      <div className="flex h-12 items-center px-4">
        <Logo />
      </div>
      <div className="space-y-1 px-4 pt-6">
        <div className="text-[56px] leading-none tabular-nums" data-accent>
          404
        </div>
        <div className="text-[14px] text-[#767676]">Такої сторінки немає. Можливо, товар зник з полиць.</div>
      </div>
      <D3 h={330}>
        <Stage y={270} k={1.1} view="rotateX(-14deg)">
          <SpinTop kick={kick} />
        </Stage>
        <button type="button" data-no-pan aria-label="Закрутити дзигу" onClick={() => setKick((v) => v + 1)} className="absolute inset-0 cursor-pointer" />
      </D3>
      <div className="px-4">
        <div className="grid h-11 place-items-center bg-[#0a4bff] text-[14px] font-semibold text-white">На головну</div>
      </div>
    </Mock>
  );
}

function MockDesktop() {
  const [y, setY] = useState(0);
  return (
    <Mock
      wide
      title="Головна на десктопі"
      where="Тіла лише контуром, тонко, праворуч за верхнім блоком; ледь пливуть при прокрутці й повільно обертаються. Нічого не заступають і не реагують на клік. На телефоні їх немає. Прокрутіть сторінку колесом."
    >
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[460px]" style={{ perspective: '900px' }}>
        <Floaters y={y} />
      </div>
      <div className="om-noscroll absolute inset-0 overflow-y-auto" data-wheel data-no-pan onScroll={(e) => setY(e.currentTarget.scrollTop)}>
        <div className="flex h-14 items-center justify-between border-b border-[#e6e6e6] px-8">
          <Logo />
          <span className="flex gap-2">
            <Ph h={30} className="w-16" />
            <Ph h={30} className="w-14" />
          </span>
        </div>
        <div className="max-w-[520px] space-y-4 px-8 pt-12 pb-10">
          <div className="text-[40px] leading-[1.05]" data-accent>
            Ціни 14 мереж в одному місці
          </div>
          <div className="text-[15px] text-[#767676]">Один товар — усі пакування, усі мережі, дві країни.</div>
          <div className="flex h-12 items-center border border-[#9a9a9a] px-4 text-[15px] text-[#8a8a8a]">Пошук товару або бренду</div>
        </div>
        <div className="space-y-4 px-8 pb-10">
          <div className="text-[22px]" data-accent>
            Найвигідніше в кількох мережах
          </div>
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="space-y-2 bg-white/80">
                <Ph h={150} />
                <Ph h={10} className="w-3/4" />
                <div className="text-[14px] font-semibold tabular-nums">{ua(29.9 + i * 7.5)} ₴</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Mock>
  );
}

const MODES: { id: Mode; label: string }[] = [
  { id: 'auto', label: 'як задумано' },
  { id: 'fill', label: 'усе фарбою' },
  { id: 'line', label: 'усе контуром' },
];

export function ShapesBoard() {
  const [mode, setMode] = useState<Mode>('auto');
  return (
    <div className={`${medeoSans.variable} om-shapes w-[1940px] space-y-6`}>
      <style>{CSS}</style>
      <div role="radiogroup" aria-label="Фарба" className="flex w-fit gap-px bg-[#cfcfcf] p-px text-[13px]" data-no-pan>
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className={`px-3 py-1.5 ${mode === m.id ? 'bg-[#111] text-white' : 'bg-white'}`}>
            {m.label}
          </button>
        ))}
      </div>
      <ModeCtx.Provider value={mode}>
        <div className="grid w-[1780px] grid-cols-4 gap-x-[60px] gap-y-10">
          <VariantsTile />
          <PodiumTile />
          <RollingTile />
          <UnfoldTile />
          <CartonTile />
          <DropTile />
          <DepthTile />
          <TopTile />
        </div>
        <div className="space-y-2 pt-12">
          <div className="text-[28px]" data-accent>
            Куди це стає в інтерфейсі
          </div>
          <div className="max-w-[900px] text-[14px] leading-snug text-[#555]">
            Ті самі тіла в каркасах екранів етапу 7. На білому тлі вони фарбуються кобальтом, акцент — помаранчевий. Розмір — від 14 до 120 px: 3D лише підказує, що відбувається, і ніколи не заступає ціни. На весь екран — тільки 404.
          </div>
        </div>
        <div className="flex gap-[60px]">
          <MockProduct />
          <MockHome />
          <MockSearch />
          <MockSaved />
          <Mock404 />
        </div>
        <MockDesktop />
      </ModeCtx.Provider>
    </div>
  );
}
