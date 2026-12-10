'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { medeoSans } from './fonts';
import { GROUND, INK, SPRING, CSS, ModeCtx, useLook, ON_WHITE, PaintCtx, reduced, N, Stage, Box, Cone, Roller, Net, useBlink, Carton, ua, Bars, SpinTop, type Look, type Mode } from '@/components/scenes';

/**
 * 3D-фігури (09.12): прості тіла — куб, піраміда, октаедр, дзига — на чистому CSS 3D, без бібліотек.
 * Кожна фігура щось означає в OnniMart: пакування, рейтинг цін, оновлення, порожнечу.
 * На кобальті — одна фарба або лише контур, як планети з концепту «креслення»;
 * у самому інтерфейсі (біле тло) ті самі тіла фарбуються кобальтом — див. «Куди це стає».
 */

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

/** Маленькі стовпчики в значку сповіщення: просідають за мить після появи */
function ToastBars() {
  const [fallen, setFallen] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setFallen(true), 500);
    return () => clearTimeout(id);
  }, []);
  return <Bars fallen={fallen} labels={false} mini />;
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

/** Вердикт власника 09.12: yes — подобається, no — не підійшло */
type Verdict = 'yes' | 'no';
const VERDICT: Record<Verdict, { label: string; cls: string }> = {
  yes: { label: 'подобається', cls: 'bg-[#111] text-white' },
  no: { label: 'не підійшло', cls: 'bg-[#e4e4e4] text-[#555]' },
};

function Tile({ n, name, what, verdict, children, onPointerMove }: { n: number; name: string; what: string; verdict: Verdict; children: ReactNode; onPointerMove?: (e: ReactPointerEvent<HTMLDivElement>) => void }) {
  return (
    <div className={`w-[400px] space-y-2 ${verdict === 'no' ? 'opacity-50' : ''}`}>
      <div className="flex items-baseline gap-2 text-[15px] font-semibold">
        <span className="text-[#767676] tabular-nums">{n}</span>
        {name}
        <span className={`px-1.5 text-[11px] font-normal ${VERDICT[verdict].cls}`}>{VERDICT[verdict].label}</span>
      </div>
      <div className="h-10 text-[12px] leading-snug text-[#767676]">{what}</div>
      <div className="relative h-[400px] overflow-hidden select-none" style={{ background: GROUND, color: INK, perspective: '900px' }} onPointerMove={onPointerMove}>
        {children}
      </div>
    </div>
  );
}

const btn = (on: boolean): CSSProperties => (on ? { background: INK, color: GROUND, border: `1.5px solid ${INK}` } : { background: 'transparent', color: INK, border: `1.5px solid ${INK}` });

function VariantsTile() {
  const [sel, setSel] = useState(1);
  const p = PACKS[sel];
  return (
    <Tile n={1} verdict="yes" name="Картка товару · варіанти" what="Стопка кубів: розмір — об'єм. Вибраний піднімається, щоб було видно: більше пакування — дешевше за літр.">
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
    <Tile n={2} verdict="no" name="Порівняння цін у мережах" what="Пірамідка зі сходинок. Найдешевша мережа вистрибує на верхівку, решта осідає нижче.">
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
    <Tile n={3} verdict="yes" name="Завантаження й оновлення цін" what="Куб перекочується з грані на грань. Кожен перекат — одна мережа оновилась: видно, що не зависло.">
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
      verdict="yes"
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
    <Tile n={5} verdict="yes" name="Порожнє «Збережене»" what="Картонна коробка з клапанами, що ледь дихають. Після ♡ товар падає всередину, клапани складаються й знову відкриваються.">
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

/** Ціна впала: fallen — останній стовпчик уже просів; play — показати ще раз із самого початку */
function useDrop() {
  const [fallen, setFallen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const play = () => {
    clearTimeout(timer.current);
    if (!fallen) return setFallen(true);
    setFallen(false);
    timer.current = setTimeout(() => setFallen(true), 900);
  };
  return { fallen, play };
}

function DropTile() {
  const { fallen, play } = useDrop();
  return (
    <Tile n={6} verdict="yes" name="Сповіщення про знижку · стовпчики" what="Історія ціни стовпчиками за п'ять днів. Ціна впала — сьогоднішній стовпчик просідає нижче за всі попередні, контур старої висоти лишається.">
      <Stage x="38%" y={232} view="rotateX(-16deg) rotateY(-24deg)">
        <Bars fallen={fallen} />
      </Stage>
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-5">
        <div className="text-[13px]">METRO · Coca-Cola 1 л</div>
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
    <Tile n={7} verdict="no" name="Головна на десктопі · тло" what="Куб, піраміда, октаедр і стовпчик на різній глибині ледь пливуть при прокрутці. Прокрутіть плитку колесом.">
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
  const hit = useRef<HTMLButtonElement>(null);
  return (
    <Tile n={8} verdict="yes" name="Сторінка 404 · дзига" what="Справжня фізика: поки крутиться швидко — стоїть і повільно прецесує; сповільнилась — хитається й падає на обідок, котиться й зупиняється. Тінь — від світла згори. Тап розкручує її швидше; лежачу — піднімає й закручує.">
      <div className="absolute inset-x-5 top-5 space-y-1">
        <div className="text-[44px] leading-none tabular-nums" data-accent>
          404
        </div>
        <div className="text-[13px] opacity-80">Такої сторінки немає — а дзига ще крутиться.</div>
      </div>
      <Stage y={318} view="rotateX(-14deg)">
        <SpinTop hit={hit} />
      </Stage>
      <button ref={hit} type="button" data-no-pan aria-label="Розкрутити дзигу" className="absolute inset-x-0 top-[110px] bottom-0 cursor-pointer touch-manipulation" />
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
    <Mock title="Картка товару" where="Куби — над вибором об'єму, близько 60 px заввишки; рухаються лише при перемиканні. Сходинки біля цін у мережах не підійшли — там звичайний список.">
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
        <div className="space-y-1.5 text-[13px]">
          {rankOf(prices).map((c, r) => (
            <div key={CHAINS[c]} className="flex justify-between">
              <span className={r === 0 ? 'font-semibold' : ''}>{CHAINS[c]}</span>
              <span className={`tabular-nums ${r === 0 ? 'font-semibold text-[#ff5b1f]' : ''}`}>{ua(prices[c])} ₴</span>
            </div>
          ))}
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
    <Mock title="Головна" where="Кубик 14 px замість годинника в рядку оновлення: котиться, поки приходять ціни. Знижка — сповіщення згори: у значку сьогоднішній стовпчик просідає нижче за попередні дні (кожні 6 с для показу).">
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
          <D3 h={56} className="w-[60px] shrink-0 overflow-hidden bg-[#f3f4f7]">
            <Stage x={30} y={46} k={0.34} view="rotateX(-16deg) rotateY(-28deg)">
              <ToastBars />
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
  const hit = useRef<HTMLButtonElement>(null);
  return (
    <Mock title="404 і «немає зв'язку»" where="Дзига на весь перший екран — єдине місце, де 3D велике. Крутиться, падає; тап розкручує швидше, лежачу — піднімає. Той самий екран — коли зник інтернет.">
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
          <SpinTop hit={hit} />
        </Stage>
        <button ref={hit} type="button" data-no-pan aria-label="Розкрутити дзигу" className="absolute inset-0 cursor-pointer touch-manipulation" />
      </D3>
      <div className="px-4">
        <div className="grid h-11 place-items-center bg-[#0a4bff] text-[14px] font-semibold text-white">На головну</div>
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
            Ті самі тіла в каркасах екранів етапу 7. На білому тлі вони фарбуються кобальтом, акцент — помаранчевий. Розмір — від 14 до 120 px: 3D лише підказує, що відбувається, і ніколи не заступає ціни. На весь екран — тільки 404. Сходинки (2) і тло десктопа (7) не підійшли, їх тут немає.
          </div>
        </div>
        <div className="flex gap-[60px]">
          <MockProduct />
          <MockHome />
          <MockSearch />
          <MockSaved />
          <Mock404 />
        </div>
      </ModeCtx.Provider>
    </div>
  );
}
