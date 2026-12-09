'use client';

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { medeoSans } from './fonts';

/**
 * 3D-фігури (09.12): прості тіла — куб, піраміда, октаедр — на чистому CSS 3D, без бібліотек.
 * Кожна фігура щось означає в OnniMart: пакування, рейтинг цін, оновлення, порожнечу.
 * Одна фарба або лише контур на кобальті — як планети з концепту «креслення».
 */

const GROUND = '#0a4bff';
const INK = '#f4f1e6';
const HOT = '#ff5b1f';
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const SPRING = 'cubic-bezier(.3,1.5,.5,1)';
const ROLL = 56;

const CSS = `
.om-shapes { font-family: var(--f-medeo), system-ui, sans-serif; font-feature-settings: 'ss03', 'ss04', 'ss05', 'ss06'; }
.om-shapes [data-accent] { font-weight: 800; font-variation-settings: 'opsz' 32; letter-spacing: -0.035em; }
.om-shapes .p3 { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-style: preserve-3d; }
.om-shapes .f3 { position: absolute; transform-style: preserve-3d; }
.om-shapes .om-noscroll { scrollbar-width: none; }
.om-shapes .om-noscroll::-webkit-scrollbar { display: none; }
.om3-spin { animation: om3-spin 16s linear infinite; }
.om3-spin-slow { animation: om3-spin 28s linear infinite; }
@keyframes om3-spin { to { transform: rotateY(360deg); } }
.om3-roll { animation: om3-roll 1.2s cubic-bezier(.55,0,.35,1) infinite; }
.om3-belt { animation: om3-belt 1.2s cubic-bezier(.55,0,.35,1) infinite; }
@keyframes om3-roll { 0% { transform: rotateZ(0); } 62%, 100% { transform: rotateZ(90deg); } }
@keyframes om3-belt { 0% { transform: translateX(0); } 62%, 100% { transform: translateX(-${ROLL}px); } }
.om3-lid { animation: om3-lid 2.2s ease-in-out infinite; }
@keyframes om3-lid { 0%, 100% { transform: rotateX(-5deg); } 50% { transform: rotateX(6deg); } }
.om3-drop { animation: om3-drop .9s both; }
@keyframes om3-drop {
  0% { transform: translateY(-190px) rotateY(0); animation-timing-function: cubic-bezier(.5,0,1,1); }
  62% { transform: translateY(0) rotateY(160deg); animation-timing-function: ease-out; }
  78% { transform: translateY(-14px) rotateY(190deg); animation-timing-function: ease-in; }
  100% { transform: translateY(0) rotateY(210deg); }
}
.om3-snap { animation: om3-snap .95s both; }
@keyframes om3-snap {
  0% { transform: rotateY(0) rotateX(0); animation-timing-function: cubic-bezier(.6,0,.9,.6); }
  52% { transform: rotateY(400deg) rotateX(-24deg); animation-timing-function: ease-out; }
  70% { transform: rotateY(348deg) rotateX(6deg); }
  84% { transform: rotateY(366deg) rotateX(0); }
  100% { transform: rotateY(360deg) rotateX(0); }
}
.om3-toast { animation: om3-toast .5s ${EASE} both; }
@keyframes om3-toast { from { transform: translateY(-120%); opacity: 0; } }
.om3-teeter { animation: om3-teeter 1.8s ease-in-out infinite alternate; }
@keyframes om3-teeter { from { transform: rotateZ(-5deg); } to { transform: rotateZ(5deg); } }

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

const paint = (look: Look, hot?: boolean): CSSProperties =>
  look === 'fill'
    ? { background: hot ? HOT : INK, border: `1.5px solid ${GROUND}`, color: GROUND }
    : { background: 'transparent', border: `1.5px solid ${hot ? HOT : INK}`, color: INK };

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Точка в просторі: усе всередині лишається 3D */
function N({ t, className = '', style, children }: { t?: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`p3 ${className}`} style={{ transform: t, ...style }}>
      {children}
    </div>
  );
}

/** Грань з центром у точці */
function Face({ w, h, t, look, hot, children }: { w: number; h: number; t: string; look: Look; hot?: boolean; children?: ReactNode }) {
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

/** Піраміда: основа a×a на висоті 0, верхівка на h вище */
function Pyramid({ a, h, look, hot }: { a: number; h: number; look: Look; hot?: boolean }) {
  const l = Math.hypot(h, a / 2);
  const tilt = (Math.asin(a / 2 / l) * 180) / Math.PI;
  const fill = look === 'fill' ? (hot ? HOT : INK) : 'none';
  const stroke = look === 'fill' ? GROUND : hot ? HOT : INK;
  return (
    <div className="p3">
      {[0, 1, 2, 3].map((i) => (
        <svg
          key={i}
          className="absolute overflow-visible"
          width={a}
          height={l}
          style={{ left: -a / 2, top: -l, transformOrigin: '50% 100%', transform: `rotateY(${i * 90}deg) translateZ(${a / 2}px) rotateX(${tilt}deg)` }}
        >
          <polygon points={`${a / 2},0.75 ${a - 0.75},${l - 0.75} 0.75,${l - 0.75}`} fill={fill} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
        </svg>
      ))}
      <Face w={a} h={a} t="rotateX(90deg)" look={look} hot={hot} />
    </div>
  );
}

/** Октаедр: дві піраміди основами докупи, центр у точці */
function Octa({ a, h, look, hot }: { a: number; h: number; look: Look; hot?: boolean }) {
  return (
    <div className="p3">
      <Pyramid a={a} h={h} look={look} hot={hot} />
      <N t="scaleY(-1)">
        <Pyramid a={a} h={h} look={look} hot={hot} />
      </N>
    </div>
  );
}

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

const PACKS = [
  { v: 0.5, label: '0,5 л', price: 32.9 },
  { v: 1, label: '1 л', price: 49.9 },
  { v: 2, label: '2 л', price: 79.9 },
];

/** 1 — варіанти пакування: вибраний куб піднімається й зафарбовується, решта — контур */
function Variants() {
  const [sel, setSel] = useState(1);
  const fill = useLook('fill');
  const line = useLook('line');
  const xs = [-112, -4, 116];
  const per = PACKS.map((p) => p.price / p.v);
  const best = per.indexOf(Math.min(...per));
  const p = PACKS[sel];
  return (
    <Tile n={1} name="Картка товару · варіанти" what="Стопка кубів: розмір — об'єм. Вибраний піднімається, щоб було видно: більше пакування — дешевше за літр.">
      <N style={{ left: '50%', top: 210 }} t="rotateX(-18deg) rotateY(-26deg)">
        {PACKS.map((pk, i) => {
          const w = 50 * Math.cbrt(pk.v);
          const h = w * 1.5;
          const on = i === sel;
          return (
            <N key={pk.label} t={`translate3d(${xs[i]}px, ${on ? -20 : 0}px, 0) rotateY(${on ? -22 : 0}deg) scale3d(${on ? 1.1 : 1}, ${on ? 1.1 : 1}, ${on ? 1.1 : 1})`} style={{ transition: `transform .6s ${SPRING}` }}>
              <N t={`translateY(${-h / 2}px)`}>
                <Box w={w} h={h} d={w * 0.8} look={on ? fill : line} hot={on && i === best} />
              </N>
            </N>
          );
        })}
      </N>
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-5">
        <div className="flex items-baseline justify-between text-[14px]">
          <span>Coca-Cola · {p.label}</span>
          <span className="font-semibold tabular-nums">{ua(p.price)} ₴</span>
        </div>
        <div className="flex items-baseline justify-between text-[12px] opacity-80">
          <span>{sel === best ? 'найвигідніше за літр' : `за літр дорожче на ${ua(per[sel] - per[best])} ₴`}</span>
          <span className="tabular-nums">{ua(per[sel])} ₴/л</span>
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

const CHAINS = ['Сільпо', 'NOVUS', 'METRO'];
const STEPS = [
  { x: 0, h: 92 },
  { x: -90, h: 62 },
  { x: 90, h: 38 },
];

/** 2 — порівняння цін: сходинки-піраміда, найдешевша мережа вистрибує нагору */
function Podium() {
  const [prices, setPrices] = useState([49.9, 47.5, 45.9]);
  const line = useLook('line');
  const fill = useLook('fill');
  const order = CHAINS.map((_, i) => i).sort((a, b) => prices[a] - prices[b]);
  const rank = (c: number) => order.indexOf(c);
  const shuffle = () => {
    for (let k = 0; k < 20; k++) {
      const next = prices.map(() => Math.round((43 + Math.random() * 9) * 10) / 10 - 0.01);
      if (new Set(next).size === next.length && next.indexOf(Math.min(...next)) !== order[0]) return setPrices(next);
    }
  };
  return (
    <Tile n={2} name="Порівняння цін у мережах" what="Пірамідка зі сходинок. Найдешевша мережа вистрибує на верхівку, решта осідає нижче.">
      <N style={{ left: '50%', top: 236 }} t="rotateX(-20deg) rotateY(-24deg)">
        {STEPS.map((s, i) => (
          <N key={i} t={`translate3d(${s.x}px, ${-s.h / 2}px, 0)`}>
            <Box w={88} h={s.h} d={78} look={line} front={<span className="text-[13px] font-semibold tabular-nums">{i + 1}</span>} />
          </N>
        ))}
        {CHAINS.map((c, i) => {
          const s = STEPS[rank(i)];
          return (
            <N key={c} t={`translate3d(${s.x}px, ${-s.h - 17}px, 0)`} style={{ transition: `transform .7s ${SPRING}` }}>
              <Box w={34} look={fill} hot={rank(i) === 0} />
              <N t="translateY(-30px)">
                <div className="absolute -translate-x-1/2 -translate-y-full text-[12px] font-semibold whitespace-nowrap">{c}</div>
              </N>
            </N>
          );
        })}
      </N>
      <div className="absolute inset-x-0 bottom-0 space-y-2 p-5">
        <div className="space-y-1 text-[13px]">
          {order.map((c, r) => (
            <div key={CHAINS[c]} className="flex justify-between">
              <span>
                <span className="inline-block w-5 tabular-nums opacity-70">{r + 1}</span>
                {CHAINS[c]}
              </span>
              <span className="tabular-nums">{ua(prices[c])} ₴</span>
            </div>
          ))}
        </div>
        <button type="button" data-no-pan onClick={shuffle} className="h-9 w-full text-[14px] font-semibold" style={btn(false)}>
          Нові ціни
        </button>
      </div>
    </Tile>
  );
}

/** 3 — оновлення цін: куб перекочується з грані на грань, кожен перекат — одна мережа */
function Rolling() {
  const look = useLook('line');
  const [n, setN] = useState(0);
  const done = n % 4;
  return (
    <Tile n={3} name="Завантаження й оновлення цін" what="Куб перекочується з грані на грань. Кожен перекат — одна мережа оновилась: видно, що не зависло.">
      <N style={{ left: '50%', top: 200 }} t="rotateX(-24deg) rotateY(-34deg)">
        <N className="om3-belt">
          <div
            className="f3"
            style={{
              left: -4.5 * ROLL,
              top: -ROLL / 2,
              width: 8 * ROLL,
              height: ROLL,
              transform: 'rotateX(90deg)',
              backgroundImage: `repeating-linear-gradient(90deg, ${INK} 0 1.5px, transparent 1.5px ${ROLL}px)`,
              maskImage: 'linear-gradient(90deg, transparent, #000 35%, #000 65%, transparent)',
              opacity: 0.55,
            }}
          />
          <div className="f3 om3-roll" onAnimationIteration={() => setN((v) => v + 1)} style={{ left: -ROLL / 2, top: -ROLL, width: ROLL, height: ROLL, transformOrigin: '100% 100% 0' }}>
            <N style={{ left: ROLL / 2, top: ROLL / 2 }}>
              <Box w={ROLL} look={look} />
            </N>
          </div>
        </N>
      </N>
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

const S = 50;
/** Клапан розгортки, що обертається навколо спільного ребра з батьківською гранню */
function Flap({ at, shut, delay, look, children }: { at: 'w' | 'e' | 'n' | 's'; shut: boolean; delay: number; look: Look; children?: ReactNode }) {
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

/** 4 — порожній пошук: куб розкладається в розгортку й складається назад */
function Unfold() {
  const look = useLook('fill');
  const [shut, setShut] = useState(true);
  const [tilt, setTilt] = useState(0);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setShut((v) => !v), 2600);
    return () => clearInterval(id);
  }, []);
  const d = (closing: number, opening: number) => (shut ? closing : opening);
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
      <N style={{ left: '50%', top: 205 }} t={`rotateX(56deg) rotateZ(${-30 + tilt}deg)`}>
        <div className="f3" style={{ left: -S / 2, top: -S / 2, width: S, height: S, transition: `transform .4s ${EASE}`, ...paint(look) }}>
          <Flap at="w" shut={shut} delay={d(0, 260)} look={look} />
          <Flap at="e" shut={shut} delay={d(90, 260)} look={look} />
          <Flap at="s" shut={shut} delay={d(180, 260)} look={look} />
          <Flap at="n" shut={shut} delay={d(180, 260)} look={look}>
            <Flap at="n" shut={shut} delay={d(520, 0)} look={look} />
          </Flap>
        </div>
      </N>
      <div className="absolute inset-x-0 bottom-0 space-y-1 p-5">
        <div className="text-[20px]" data-accent>
          Нічого не знайшли
        </div>
        <div className="text-[13px] opacity-80">Спробуйте коротше: «кокос» або «молоко 0,5»</div>
      </div>
    </Tile>
  );
}

/** 5 — порожній список бажань: відкрита коробка, кришка гойдається, збережений товар падає всередину */
function Wish() {
  const look = useLook('fill');
  const [count, setCount] = useState(0);
  const [gulp, setGulp] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const W = 100;
  const H = 58;
  const D = 76;
  const add = () => {
    setCount((c) => c + 1);
    setGulp(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setGulp(false), 700);
  };
  return (
    <Tile n={5} name="Порожній список бажань" what="Відкрита коробка, кришка ледь гойдається. Після ♡ товар падає всередину, кришка підстрибує.">
      <N style={{ left: '50%', top: 236 }} t="rotateX(-28deg) rotateY(-32deg)">
        <N t={`translateY(${-H / 2}px)`}>
          <Box w={W} h={H} d={D} look={look} open />
        </N>
        <N t={`translate3d(0, ${-H}px, ${-D / 2}px)`}>
          <div className="f3" style={{ left: -W / 2, top: -D, width: W, height: D, transformOrigin: '50% 100%', transform: `rotateX(${gulp ? 14 : -58}deg)`, transition: `transform .45s ${SPRING}` }}>
            <div className="f3 om3-lid inset-0" style={{ transformOrigin: '50% 100%', ...paint(look) }} />
          </div>
        </N>
        {count > 0 && (
          <N key={count} className="om3-drop">
            <N t="translateY(-12px)">
              <Box w={24} look={look} hot />
            </N>
          </N>
        )}
      </N>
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

/** 6 — сповіщення про знижку: октаедр різко повертається й клацає на місце */
function Discount() {
  const look = useLook('fill');
  const [k, setK] = useState(0);
  return (
    <Tile n={6} name="Сповіщення про знижку" what="Октаедр різко повертається й «клацає» на місце — ціна впала, щось сталось.">
      {k > 0 && (
        <div key={k} className="om3-toast absolute inset-x-5 top-5 flex items-center gap-3 px-3 py-2.5" style={{ background: INK, color: GROUND }}>
          <span className="grid size-7 shrink-0 place-items-center text-[13px] font-bold" style={{ background: HOT, color: INK }}>
            %
          </span>
          <div className="min-w-0 text-[13px] leading-tight">
            <div className="font-semibold">METRO · Coca-Cola 1 л</div>
            <div className="tabular-nums">
              <s className="opacity-60">49,90</s> → 43,90 ₴ · −12 %
            </div>
          </div>
        </div>
      )}
      <N style={{ left: '50%', top: 200 }} t="rotateX(-16deg)">
        <N className="om3-spin-slow">
          <N key={k} className={k ? 'om3-snap' : ''}>
            <Octa a={78} h={66} look={look} hot={k > 0} />
          </N>
        </N>
      </N>
      <div className="absolute inset-x-0 bottom-0 p-5">
        <button type="button" data-no-pan onClick={() => setK((v) => v + 1)} className="h-9 w-full text-[14px] font-semibold" style={btn(false)}>
          Ціна впала
        </button>
      </div>
    </Tile>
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

/** 7 — тло головної: кілька тіл на різній глибині, пливуть при прокрутці */
function Depth() {
  const look = useLook('line');
  const [y, setY] = useState(0);
  return (
    <Tile n={7} name="Головна на десктопі · тло" what="Куб, піраміда, октаедр і стовпчик на різній глибині ледь пливуть при прокрутці. Прокрутіть плитку колесом.">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        {FLOAT.map((f, i) => (
          <N key={i} style={{ left: '50%' }} t={`translate3d(${f.x}px, ${f.y - y * f.k}px, ${f.z}px) rotateX(-18deg)`}>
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
        ))}
      </div>
      <div className="om-noscroll absolute inset-0 overflow-y-auto" data-wheel data-no-pan onScroll={(e) => setY(e.currentTarget.scrollTop)}>
        <div className="space-y-4 p-5 pb-16">
          <div className="text-[22px] leading-tight" data-accent>
            Найвигідніше в кількох мережах
          </div>
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-[120px] border backdrop-blur-[2px]" style={{ borderColor: 'rgba(244,241,230,.35)', background: 'rgba(10,75,255,.55)' }}>
                <div className="p-2 text-[12px] opacity-80 tabular-nums">{ua(29.9 + i * 7.5)} ₴</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Tile>
  );
}

/** 8 — сторінка 404: піраміда стоїть на вершині й хитається; штовхніть — впаде й підніметься */
function Tumble() {
  const look = useLook('fill');
  const [a, setA] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'drag' | 'fall' | 'rise'>('idle');
  const grab = useRef<{ x0: number; scale: number } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const H = 92;
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    timers.current.forEach(clearTimeout);
    const el = e.currentTarget;
    grab.current = { x0: e.clientX, scale: el.getBoundingClientRect().width / el.offsetWidth || 1 };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // штучні вказівники не захоплюються
    }
    setPhase('drag');
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g) return;
    setA(Math.max(-75, Math.min(75, ((e.clientX - g.x0) / g.scale) * 0.4)));
  };
  const up = () => {
    if (!grab.current) return;
    grab.current = null;
    if (Math.abs(a) > 28) {
      setPhase('fall');
      setA(Math.sign(a) * 108);
      later(() => {
        setPhase('rise');
        setA(0);
      }, 600);
      later(() => setPhase('idle'), 1700);
    } else {
      setPhase('rise');
      setA(0);
      later(() => setPhase('idle'), 1000);
    }
  };
  const how = { drag: 'none', fall: 'transform .45s cubic-bezier(.5,0,1,.6)', rise: `transform .95s ${SPRING}`, idle: 'none' }[phase];
  return (
    <Tile n={8} name="Сторінка 404" what="Піраміда стоїть на вершині й хитається. Штовхніть її мишкою: впаде й підніметься.">
      <div className="absolute inset-x-5 top-5 space-y-1">
        <div className="text-[44px] leading-none tabular-nums" data-accent>
          404
        </div>
        <div className="text-[13px] opacity-80">Такої сторінки немає. Штовхніть піраміду.</div>
      </div>
      <div className="absolute inset-x-0 top-[300px] h-px" style={{ background: INK, opacity: 0.5 }} />
      <N style={{ left: '50%', top: 300 }} t="rotateX(-10deg)">
        <N t={`rotateZ(${a}deg)`} style={{ transition: how }}>
          <N className={phase === 'idle' ? 'om3-teeter' : ''}>
            <N className="om3-spin">
              <N t={`translateY(${-H}px) rotateX(180deg)`}>
                <Pyramid a={92} h={H} look={look} />
              </N>
            </N>
          </N>
        </N>
      </N>
      <div className="absolute inset-x-0 top-[110px] h-[220px] cursor-grab touch-none active:cursor-grabbing" data-no-pan onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
    </Tile>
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
    <div className={`${medeoSans.variable} om-shapes w-[1780px] space-y-6`}>
      <style>{CSS}</style>
      <div role="radiogroup" aria-label="Фарба" className="flex w-fit gap-px bg-[#cfcfcf] p-px text-[13px]" data-no-pan>
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className={`px-3 py-1.5 ${mode === m.id ? 'bg-[#111] text-white' : 'bg-white'}`}>
            {m.label}
          </button>
        ))}
      </div>
      <ModeCtx.Provider value={mode}>
        <div className="grid grid-cols-4 gap-x-[60px] gap-y-10">
          <Variants />
          <Podium />
          <Rolling />
          <Unfold />
          <Wish />
          <Discount />
          <Depth />
          <Tumble />
        </div>
      </ModeCtx.Provider>
    </div>
  );
}
