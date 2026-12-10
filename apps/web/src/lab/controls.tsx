'use client';

import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { Stage7 } from './wireframe';

/**
 * Свої перемикачі, галочки й радіо для OnniMart. Частина — справжнє CSS 3D (кубик, клавіша, табличка,
 * монета), частина — пласкі з характером (штамп, крапля). Колір — акцент із кола; кути прямі, крім радіо.
 * Зі «зменшеним рухом» стан міняється миттєво.
 */

type FaceName = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';
const FACE: Record<FaceName, string> = {
  front: 'translateZ(var(--h))',
  back: 'rotateY(180deg) translateZ(var(--h))',
  right: 'rotateY(90deg) translateZ(var(--h))',
  left: 'rotateY(-90deg) translateZ(var(--h))',
  top: 'rotateX(90deg) translateZ(var(--h))',
  bottom: 'rotateX(-90deg) translateZ(var(--h))',
};
const WHITE = 'bg-white shadow-[inset_0_0_0_1.5px_var(--acc,#000)]';
const FILL = 'bg-[var(--acc,#000)] text-[var(--on-acc,#fff)] shadow-[inset_0_0_0_1.5px_var(--acc,#000)]';
const SHADE = 'bg-[color-mix(in_srgb,var(--acc,#000)_22%,white)] shadow-[inset_0_0_0_1.5px_var(--acc,#000)]';

/** Кубик із шести граней; `paint` — клас і вміст кожної грані */
function Cube({ s, paint, className = '', style }: { s: number; paint: (f: FaceName) => [string, ReactNode?]; className?: string; style?: CSSProperties }) {
  return (
    <div className={`omc-3d relative ${className}`} style={{ width: s, height: s, '--h': `${s / 2}px`, ...style } as CSSProperties}>
      {(Object.keys(FACE) as FaceName[]).map((f) => {
        const [cls, child] = paint(f);
        return (
          <div key={f} className={`absolute inset-0 flex items-center justify-center ${cls}`} style={{ transform: FACE[f] }}>
            {child}
          </div>
        );
      })}
    </div>
  );
}

const CSS = `
.omc-3d{transform-style:preserve-3d}
.omc-t{transition:transform .42s cubic-bezier(.3,1.3,.5,1),background-color .25s,translate .42s cubic-bezier(.3,1.3,.5,1),rotate .42s cubic-bezier(.3,1.3,.5,1)}

@keyframes omc-squash{0%{scale:1 1}45%{scale:1.7 .78}75%{scale:.9 1.08}100%{scale:1 1}}
.omc-squash{animation:omc-squash .4s cubic-bezier(.3,.7,.4,1)}

@keyframes omc-stamp{0%{scale:1.9;opacity:0}55%{scale:.86;opacity:1}78%{scale:1.06}100%{scale:1}}
.omc-stamp{animation:omc-stamp .34s cubic-bezier(.3,.7,.4,1) both}
.omc-draw{stroke-dasharray:24;stroke-dashoffset:24;animation:omc-draw .22s .16s ease-out forwards}
@keyframes omc-draw{to{stroke-dashoffset:0}}

@keyframes omc-jelly{0%{transform:none}30%{transform:scale(1.45,.72) rotateY(calc(var(--w)*28deg))}55%{transform:scale(.86,1.14) rotateY(calc(var(--w)*-14deg))}75%{transform:scale(1.08,.94) rotateY(calc(var(--w)*6deg))}100%{transform:none}}
.omc-jelly{animation:omc-jelly .5s cubic-bezier(.3,.7,.4,1)}

@keyframes omc-stamp3{0%{transform:translateZ(80px) rotateX(-18deg) rotateY(16deg);opacity:0}20%{opacity:1}46%{transform:translateZ(6px) rotateX(0) rotateY(0)}58%{transform:translateZ(6px) scale(1.06,.94)}100%{transform:translateZ(90px) rotateX(-8deg) rotateY(-10deg);opacity:0}}
.omc-stamp3{animation:omc-stamp3 .62s cubic-bezier(.4,0,.3,1) both}
@keyframes omc-ink{from{opacity:0;transform:scale(1.12)}to{opacity:1;transform:none}}
.omc-ink{animation:omc-ink .14s .27s ease-out both}

@keyframes omc-wave{to{transform:translateX(11px)}}
.omc-wave{animation:omc-wave .8s linear infinite}

@keyframes omc-popup{0%{transform:translateY(3px)}45%{transform:translateY(-3px)}70%{transform:translateY(1px)}100%{transform:none}}
.omc-popup{animation:omc-popup .42s .05s cubic-bezier(.3,.7,.4,1) both}

@media (prefers-reduced-motion: reduce){.omc-t,.omc-t *,.omc-tr{transition:none!important}.omc-squash,.omc-stamp,.omc-draw,.omc-jelly,.omc-stamp3,.omc-ink,.omc-wave,.omc-popup{animation:none!important;stroke-dashoffset:0}.omc-stamp3{display:none}}
`;

/** Стилі елементів вибору — для інших кадрів, де вони вже стоять у сторінках */
export const CONTROLS_CSS = CSS;

/* ——— Перемикачі ——— */

type Ctl = { on: boolean; set: (v: boolean) => void; label: string };

function Hit({ on, set, label, children, role = 'switch', className = '' }: Ctl & { children: ReactNode; role?: 'switch' | 'checkbox'; className?: string }) {
  return (
    <button type="button" role={role} aria-checked={on} aria-label={label} data-no-pan onClick={() => set(!on)} className={`relative shrink-0 ${className}`}>
      {children}
    </button>
  );
}

/** S1 · кубик котиться доріжкою на чверть оберту й фарбується акцентом */
function SwCube(p: Ctl) {
  return (
    <Hit {...p} className={`h-7 w-[54px] border-[1.5px] transition-colors duration-300 ${p.on ? 'border-[var(--acc,#000)] bg-[color-mix(in_srgb,var(--acc,#000)_14%,white)]' : 'border-[#9a9a9a] bg-white'}`}>
      <span className="absolute top-[3px] left-[4px] block [perspective:240px]">
        <span className="omc-3d omc-t block" style={{ translate: p.on ? '24px 0' : '0 0' }}>
          <span className="omc-3d block" style={{ transform: 'rotateX(-24deg) rotateY(-28deg)' }}>
            <Cube s={18} className="omc-t" style={{ rotate: p.on ? 'z 90deg' : 'z 0deg' }} paint={(f) => [f === 'front' ? `transition-colors duration-300 ${p.on ? FILL : WHITE}` : f === 'top' || f === 'right' ? SHADE : WHITE]} />
          </span>
        </span>
      </span>
    </Hit>
  );
}

/** S2 · клавіша-гойдалка, як вимикач на стіні: натиснутий бік западає */
function SwRocker(p: Ctl) {
  return (
    <Hit {...p} className="h-7 w-[54px] [perspective:140px]">
      <span className="omc-3d omc-t absolute inset-0 flex" style={{ transform: `rotateY(${p.on ? -20 : 20}deg)` }}>
        <span className={`flex flex-1 items-center justify-center border-[1.5px] border-r-0 transition-colors duration-200 ${p.on ? 'border-[var(--acc,#000)] bg-white text-[#9a9a9a]' : 'border-[#555] bg-[#e9e9e9] text-[#111]'}`}>
          <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-current" />
        </span>
        <span className={`flex flex-1 items-center justify-center border-[1.5px] transition-colors duration-200 ${p.on ? 'border-[var(--acc,#000)] bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'border-[#9a9a9a] bg-white text-[#9a9a9a]'}`}>
          <span className="h-3 w-[2px] bg-current" />
        </span>
      </span>
    </Hit>
  );
}

/** S3 · плаский, з характером: повзунок розтягується в русі й сплющується, заливка біжить за ним */
export function SwSquash(p: Ctl) {
  const [n, setN] = useState(0);
  return (
    <Hit {...p} set={(v) => (p.set(v), setN(n + 1))} className="h-7 w-[54px] overflow-hidden border-[1.5px] border-[var(--acc,#000)] bg-white">
      <span className="absolute inset-0 bg-[var(--acc,#000)] transition-[clip-path] duration-300 ease-[cubic-bezier(.3,.7,.4,1)]" style={{ clipPath: p.on ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)' }} />
      <span className="absolute top-[3px] left-[3px] block h-[19px] w-[19px] transition-[translate] duration-300 ease-[cubic-bezier(.3,1.25,.5,1)]" style={{ translate: p.on ? '26px 0' : '0 0' }}>
        <span key={n} className={`block h-full w-full ${n ? 'omc-squash' : ''} ${p.on ? 'bg-[var(--on-acc,#fff)]' : 'bg-[var(--acc,#000)]'}`} style={{ transformOrigin: p.on ? '100% 50%' : '0 50%' }} />
      </span>
    </Hit>
  );
}

/** S4 · табличка перевертається, як на табло вокзалу: «ні» — «так» */
function SwFlip(p: Ctl) {
  return (
    <Hit {...p} className="h-7 w-[54px] [perspective:200px]">
      <span className="omc-3d omc-t absolute inset-0" style={{ transform: `rotateX(${p.on ? -180 : 0}deg)` }}>
        <span className="absolute inset-0 flex items-center justify-center border-[1.5px] border-[#9a9a9a] bg-white text-[12px] font-semibold text-[#767676] [backface-visibility:hidden]">ні</span>
        <span className="absolute inset-0 flex items-center justify-center bg-[var(--acc,#000)] text-[12px] font-bold text-[var(--on-acc,#fff)] [backface-visibility:hidden]" style={{ transform: 'rotateX(180deg)' }}>
          так
        </span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-black/10" />
      </span>
    </Hit>
  );
}

/* ——— Галочки ——— */

const CheckMark = ({ draw }: { draw?: boolean }) => (
  <svg viewBox="0 0 20 20" className="h-[15px] w-[15px]" aria-hidden>
    <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="square" className={draw ? 'omc-draw' : ''} />
  </svg>
);

/** C1 · кубик перекочується вперед: знизу підіймається грань із галочкою */
function CkCube(p: Ctl) {
  return (
    <Hit {...p} role="checkbox" className="h-[22px] w-[22px] [perspective:200px]">
      <span className="omc-3d block" style={{ transform: 'rotateX(-22deg) rotateY(-26deg)' }}>
        <Cube s={20} className="omc-t" style={{ rotate: p.on ? 'x 90deg' : 'x 0deg' }} paint={(f) => (f === 'bottom' ? [FILL, <CheckMark key="c" />] : [f === 'top' || f === 'right' ? SHADE : WHITE])} />
      </span>
    </Hit>
  );
}

/** C2 · штамп: заливка падає зверху й пружинить, галочка домальовується */
export function CkStamp(p: Ctl) {
  return (
    <Hit {...p} role="checkbox" className="h-[22px] w-[22px] border-[1.5px] border-[#9a9a9a]">
      {p.on && (
        <span className="omc-stamp absolute -inset-[1.5px] flex items-center justify-center bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]">
          <CheckMark draw />
        </span>
      )}
    </Hit>
  );
}

/** C3 · клавіша: піднята, з видимим боком; натиснута — опускається й фарбується */
function CkKey(p: Ctl) {
  return (
    <Hit {...p} role="checkbox" className="h-[25px] w-[22px]">
      <span
        className={`absolute inset-x-0 top-0 flex h-[22px] items-center justify-center border-[1.5px] transition-all duration-150 ease-out ${p.on ? 'translate-y-[3px] border-[var(--acc,#000)] bg-[var(--acc,#000)] text-[var(--on-acc,#fff)] shadow-[0_0_0_0_#000]' : 'border-[#555] bg-white text-transparent shadow-[0_3px_0_0_#555]'}`}
      >
        <CheckMark />
      </span>
    </Hit>
  );
}

/* ——— Радіо ——— */

const OPTS = ['Будь-яка знижка', '10 %', '20 %', '30 %'];
const ROW = 40;

/** R1 · кулька перекочується з лунки в лунку; відблиск крутиться, як на справжній кулі */
function RadioBall({ v, set }: { v: number; set: (i: number) => void }) {
  const y = v * ROW;
  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute left-0 z-[1] h-5 w-5 rounded-full transition-[top] duration-500 ease-[cubic-bezier(.3,1.25,.5,1)]"
        style={{ top: y + (ROW - 20) / 2, background: 'radial-gradient(circle at 34% 30%, color-mix(in srgb, var(--acc,#000) 30%, white) 0, var(--acc,#000) 48%, color-mix(in srgb, var(--acc,#000) 60%, black) 100%)', boxShadow: '0 2px 3px rgba(0,0,30,.3)' }}
      >
        <span className="absolute inset-0 transition-[rotate] duration-500 ease-[cubic-bezier(.3,1.25,.5,1)]" style={{ rotate: `${(y / 10) * 57.3}deg` }}>
          <span className="absolute top-[3px] left-1/2 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-white/70" />
        </span>
      </span>
      {OPTS.map((t, i) => (
        <RadioRow key={t} on={i === v} pick={() => set(i)} label={t}>
          <span className="h-5 w-5 rounded-full bg-[#eee] shadow-[inset_0_2px_3px_rgba(0,0,0,.28)]" />
        </RadioRow>
      ))}
    </div>
  );
}

/** R2 · монета: вибрана перевертається акцентним боком, попередня — назад */
function RadioCoin({ v, set }: { v: number; set: (i: number) => void }) {
  return (
    <div>
      {OPTS.map((t, i) => (
        <RadioRow key={t} on={i === v} pick={() => set(i)} label={t}>
          <span className="block h-5 w-5 [perspective:120px]">
            <span className="omc-3d omc-t relative block h-full w-full" style={{ transform: `rotateY(${i === v ? 180 : 0}deg)` }}>
              <span className="absolute inset-0 rounded-full border-[1.5px] border-[#9a9a9a] bg-white [backface-visibility:hidden]" />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[var(--acc,#000)] [backface-visibility:hidden]" style={{ transform: 'rotateY(180deg)' }}>
                <span className="h-2 w-2 rounded-full bg-[var(--on-acc,#fff)]" />
              </span>
            </span>
          </span>
        </RadioRow>
      ))}
    </div>
  );
}

/** R3 · крапля перетікає: спершу тягнеться до нового кола, потім відпускає старе */
function RadioDrop({ v, set }: { v: number; set: (i: number) => void }) {
  const [prev, setPrev] = useState(v);
  const down = v >= prev;
  const top = v * ROW + ROW / 2 - 5;
  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute left-[5px] z-[1] w-2.5 rounded-full bg-[var(--acc,#000)]"
        style={{
          top,
          bottom: OPTS.length * ROW - top - 10,
          // Униз — спершу тягнеться нижній край, верхній наздоганяє; угору — навпаки
          transition: `top .28s cubic-bezier(.4,0,.2,1) ${down ? '.12s' : '0s'}, bottom .28s cubic-bezier(.4,0,.2,1) ${down ? '0s' : '.12s'}`,
        }}
      />
      {OPTS.map((t, i) => (
        <RadioRow
          key={t}
          on={i === v}
          pick={() => {
            setPrev(v);
            set(i);
          }}
          label={t}
        >
          <span className={`h-5 w-5 rounded-full border-[1.5px] transition-colors duration-300 ${i === v ? 'border-[var(--acc,#000)]' : 'border-[#9a9a9a]'}`} />
        </RadioRow>
      ))}
    </div>
  );
}

function RadioRow({ on, pick, label, children }: { on: boolean; pick: () => void; label: string; children: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={on} data-no-pan onClick={pick} className="flex w-full items-center gap-3 text-left text-[14px]" style={{ height: ROW }}>
      {children}
      <span className={on ? 'font-semibold' : ''}>{label}</span>
    </button>
  );
}

/* ——— Дошка ——— */

function Demo({ name, what, children }: { name: string; what: string; children: ReactNode }) {
  return (
    <div className="w-[300px] space-y-3">
      <div className="space-y-1">
        <div className="text-[16px] font-bold text-[#111]">{name}</div>
        <div className="min-h-[48px] text-[12px] leading-snug text-[#666]">{what}</div>
      </div>
      <div className="border border-[#cfcfcf] bg-white p-4">{children}</div>
    </div>
  );
}

const ROWS = ['Пуш-сповіщення', 'Ел. пошта', 'Ціна за л / кг'];

function Switches({ C }: { C: (p: Ctl) => ReactNode }) {
  const [on, set] = useState([true, false, true]);
  return (
    <div>
      {ROWS.map((t, i) => (
        <div key={t} className={`flex h-12 items-center justify-between text-[14px] ${i ? 'border-t border-[#e5e5e5]' : ''}`}>
          {t}
          <C on={on[i]} set={(v) => set(on.map((x, j) => (j === i ? v : x)))} label={t} />
        </div>
      ))}
    </div>
  );
}

const CHECKS = ['Сільпо', 'NOVUS', 'METRO'];

function Checks({ C }: { C: (p: Ctl) => ReactNode }) {
  const [on, set] = useState([true, true, false]);
  return (
    <div>
      {CHECKS.map((t, i) => (
        <div key={t} className={`flex h-11 items-center gap-3 text-[14px] ${i ? 'border-t border-[#e5e5e5]' : ''}`}>
          <C on={on[i]} set={(v) => set(on.map((x, j) => (j === i ? v : x)))} label={t} />
          {t}
        </div>
      ))}
    </div>
  );
}

function Radios({ R }: { R: (p: { v: number; set: (i: number) => void }) => ReactNode }) {
  const [v, set] = useState(1);
  return <R v={v} set={set} />;
}

function Section({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div className="flex items-baseline gap-4 border-b border-[#cfcfcf] pb-2">
        <h2 className="text-[24px] text-[#111]">{title}</h2>
        <span className="text-[13px] text-[#767676]">{sub}</span>
      </div>
      <div className="flex gap-12">{children}</div>
    </section>
  );
}

export function ControlsBoard() {
  return (
    <Stage7>
      <style>{CSS}</style>
      <div className="w-[1500px] space-y-14 bg-[#f4f4f4] p-10">
        <Section title="Перемикачі" sub="тисніть — у кожного свій рух">
          <Demo name="S1 · кубик" what="Кубик котиться доріжкою на чверть оберту й фарбується акцентом. Справжнє 3D, як куб оновлення.">
            <Switches C={SwCube} />
          </Demo>
          <Demo name="S2 · клавіша" what="Гойдалка, як вимикач на стіні: натиснутий бік западає, другий підіймається. Коло — вимкнено, риска — увімкнено.">
            <Switches C={SwRocker} />
          </Demo>
          <Demo name="S3 · гумовий" what="Плаский: повзунок розтягується в русі й сплющується на місці, заливка біжить за ним.">
            <Switches C={SwSquash} />
          </Demo>
          <Demo name="S4 · табличка" what="Перевертається, як табло на вокзалі: «ні» сіре, «так» — акцентом. Стан читається словом, не лише кольором.">
            <Switches C={SwFlip} />
          </Demo>
        </Section>
        <Section title="Галочки" sub="кілька виборів — мережі, категорії">
          <Demo name="C1 · кубик" what="Кубик перекочується вперед — знизу підіймається грань із галочкою.">
            <Checks C={CkCube} />
          </Demo>
          <Demo name="C2 · штамп" what="Заливка падає згори, як штамп, пружинить; галочка домальовується.">
            <Checks C={CkStamp} />
          </Demo>
          <Demo name="C3 · клавіша" what="Піднята клавіша з видимим боком; натиснута — опускається й фарбується.">
            <Checks C={CkKey} />
          </Demo>
        </Section>
        <Section title="Круглий вибір" sub="один із кількох">
          <Demo name="R1 · кулька" what="Одна кулька на всю групу: перекочується з лунки в лунку, відблиск крутиться. Лунки втиснуті.">
            <Radios R={RadioBall} />
          </Demo>
          <Demo name="R2 · монета" what="Вибрана монета перевертається акцентним боком, попередня — назад.">
            <Radios R={RadioCoin} />
          </Demo>
          <Demo name="R3 · крапля" what="Крапля тягнеться до нового кола й відпускає старе — перетікає, а не стрибає.">
            <Radios R={RadioDrop} />
          </Demo>
        </Section>
      </div>
    </Stage7>
  );
}

/* ——— Коло 2 (10.12): власник обрав S2, S3, C2, R3 і чекає сміливішого 3D ——— */

/** Брусок з глибиною: грані за розмірами w×h×d, центр — посередині; `paint` — клас і вміст грані */
function Prism({ w, h, d, paint, style }: { w: number; h: number; d: number; paint: (f: FaceName) => [string, ReactNode?]; style?: CSSProperties }) {
  const faces: [FaceName, number, number, string][] = [
    ['back', w, h, `rotateY(180deg) translateZ(${d / 2}px)`],
    ['right', d, h, `rotateY(90deg) translateZ(${w / 2}px)`],
    ['left', d, h, `rotateY(-90deg) translateZ(${w / 2}px)`],
    ['top', w, d, `rotateX(90deg) translateZ(${h / 2}px)`],
    ['bottom', w, d, `rotateX(-90deg) translateZ(${h / 2}px)`],
    ['front', w, h, `translateZ(${d / 2}px)`],
  ];
  return (
    <span className="omc-3d absolute block" style={{ width: w, height: h, ...style }}>
      {faces.map(([f, fw, fh, t]) => {
        const [cls, child] = paint(f);
        return (
          <span key={f} className={`absolute flex items-center justify-center ${cls}`} style={{ width: fw, height: fh, left: (w - fw) / 2, top: (h - fh) / 2, transform: t }}>
            {child}
          </span>
        );
      })}
    </span>
  );
}

const WALL = 'bg-[#bdbdbd]';
const WALL_ACC = 'bg-[color-mix(in_srgb,var(--acc,#000)_70%,black)]';

/** S5 · брусок-гойдалка: S2, але справжній брусок з товщиною в гнізді; перекидається з пружиною, видно бокову стінку */
function SwSlab(p: Ctl) {
  return (
    <Hit {...p} className="h-[30px] w-[60px] [perspective:150px]">
      <span className="absolute inset-0 bg-[#e6e6e6] shadow-[inset_0_2px_4px_rgba(0,0,0,.28)]" />
      <span className="omc-3d omc-tr absolute top-[3px] left-[3px] block h-6 w-[54px]" style={{ transform: `rotateY(${p.on ? -24 : 24}deg)`, transition: 'transform .4s cubic-bezier(.3,1.7,.45,1)' }}>
        <Prism
          w={54}
          h={24}
          d={10}
          style={{ transform: 'translateZ(5px)' }}
          paint={(f) =>
            f === 'front'
              ? [
                  'bg-white shadow-[inset_0_0_0_1.5px_#555]',
                  <span key="f" className="flex h-full w-full">
                    <span className={`flex flex-1 items-center justify-center transition-colors duration-200 ${p.on ? 'text-[#9a9a9a]' : 'bg-[#ececec] text-[#111]'}`}>
                      <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-current" />
                    </span>
                    <span className={`flex flex-1 items-center justify-center transition-colors duration-200 ${p.on ? 'bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'text-[#9a9a9a]'}`}>
                      <span className="h-3 w-[2px] bg-current" />
                    </span>
                  </span>,
                ]
              : [f === 'right' && p.on ? WALL_ACC : WALL]
          }
        />
      </span>
    </Hit>
  );
}

/** S6 · желейний кубик: S3 в 3D — кубик їде доріжкою, тягнеться, хитається й сідає */
function SwJelly(p: Ctl) {
  const [n, setN] = useState(0);
  return (
    <Hit {...p} set={(v) => (p.set(v), setN(n + 1))} className={`h-[30px] w-[60px] border-[1.5px] transition-colors duration-300 ${p.on ? 'border-[var(--acc,#000)] bg-[color-mix(in_srgb,var(--acc,#000)_14%,white)]' : 'border-[#9a9a9a] bg-white'}`}>
      <span className="absolute top-[3px] left-[4px] block [perspective:220px]">
        <span className="omc-tr block" style={{ translate: p.on ? '28px 0' : '0 0', transition: 'translate .42s cubic-bezier(.3,1.25,.5,1)' }}>
          <span key={n} className={`omc-3d block ${n ? 'omc-jelly' : ''}`} style={{ '--w': p.on ? 1 : -1, transformOrigin: '50% 100%' } as CSSProperties}>
            <span className="omc-3d block" style={{ transform: 'rotateX(-24deg) rotateY(-28deg)' }}>
              <Cube s={20} paint={(f) => [f === 'front' ? `transition-colors duration-300 ${p.on ? FILL : WHITE}` : f === 'top' || f === 'right' ? SHADE : WHITE]} />
            </span>
          </span>
        </span>
      </span>
    </Hit>
  );
}

/** S7 · тумблер: важіль на панелі, нахиленій від нас, перекидається з клацанням; тінь лягає з другого боку */
function SwLever(p: Ctl) {
  return (
    <Hit {...p} className="h-[30px] w-[60px] [perspective:200px]">
      <span className="omc-3d absolute inset-0 block" style={{ transform: 'rotateX(38deg)' }}>
        <span className={`absolute inset-0 flex items-center justify-between border-[1.5px] px-1.5 text-[10px] font-bold transition-colors duration-200 ${p.on ? 'border-[var(--acc,#000)] bg-[color-mix(in_srgb,var(--acc,#000)_14%,white)]' : 'border-[#9a9a9a] bg-white'}`}>
          <span className={p.on ? 'text-[#bdbdbd]' : 'text-[#111]'}>0</span>
          <span className={p.on ? 'text-[var(--acc-text,#111)]' : 'text-[#bdbdbd]'}>I</span>
        </span>
        <span className="omc-tr absolute top-1/2 left-1/2 h-2.5 w-5 -translate-y-1/2 bg-black/25 blur-[2px]" style={{ translate: p.on ? '2px 0' : '-22px 0', transition: 'translate .22s cubic-bezier(.5,1.8,.4,1)' }} />
        <span className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-[#555] bg-[#ddd]" />
        <span className="omc-3d omc-tr absolute top-1/2 left-1/2 block" style={{ transform: `rotateY(${p.on ? 34 : -34}deg)`, transition: 'transform .22s cubic-bezier(.5,1.8,.4,1)' }}>
          <Prism w={7} h={7} d={24} style={{ left: -3.5, top: -3.5, transform: 'translateZ(12px)' }} paint={(f) => [f === 'front' ? `transition-colors duration-200 ${p.on ? 'bg-[var(--acc,#000)]' : 'bg-[#555]'}` : f === 'left' || f === 'bottom' ? 'bg-[#8a8a8a]' : 'bg-[#cfcfcf]']} />
        </span>
      </span>
    </Hit>
  );
}

/** Фільтр «липкої рідини»: розмиття + поріг прозорості зливають близькі кола в одну краплю */
function Goo({ id }: { id: string }) {
  return (
    <filter id={id}>
      <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b" />
      <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g" />
      <feComposite in="SourceGraphic" in2="g" operator="atop" />
    </filter>
  );
}

/** S8 · ртуть: R3 у перемикачі — крапля перетікає доріжкою, тягне хвіст і зливається; блиск робить її опуклою */
function SwMercury(p: Ctl) {
  const id = `omc-goo-${useId().replace(/:/g, '')}`;
  const x = p.on ? 30 : 0;
  const ease = 'cubic-bezier(.45,0,.2,1)';
  return (
    <Hit {...p} className={`h-[30px] w-[60px] border-[1.5px] transition-colors duration-300 ${p.on ? 'border-[var(--acc,#000)]' : 'border-[#9a9a9a]'} bg-[#f4f4f4] shadow-[inset_0_2px_3px_rgba(0,0,0,.15)]`}>
      <svg width={57} height={27} className="absolute top-0 left-0 overflow-visible drop-shadow-[0_2px_1.5px_rgba(0,0,30,.3)]" aria-hidden>
        <defs>
          <Goo id={id} />
        </defs>
        <g filter={`url(#${id})`} style={{ fill: p.on ? 'var(--acc,#000)' : '#8a8a8a', transition: 'fill .3s' }}>
          <circle cx={14} cy={13.5} r={9} className="omc-tr" style={{ transform: `translateX(${x}px)`, transition: `transform .42s ${ease}` }} />
          <circle cx={14} cy={13.5} r={6.5} className="omc-tr" style={{ transform: `translateX(${x}px)`, transition: `transform .42s ${ease} .11s` }} />
        </g>
        <ellipse cx={10.5} cy={9.5} rx={3} ry={2} fill="#fff" opacity={0.75} className="omc-tr" style={{ transform: `translateX(${x}px)`, transition: `transform .42s ${ease}` }} />
      </svg>
    </Hit>
  );
}

/** C4 · штамп у 3D: брусок-печатка опускається з-над екрана, тисне й піднімається — лишається відбиток */
function CkStamp3D(p: Ctl) {
  const [n, setN] = useState(0);
  return (
    <Hit {...p} set={(v) => (p.set(v), setN(n + 1))} role="checkbox" className="h-[22px] w-[22px] border-[1.5px] border-[#9a9a9a] [perspective:140px]">
      {p.on && (
        <span key={`i${n}`} className={`absolute -inset-[1.5px] flex items-center justify-center bg-[var(--acc,#000)] text-[var(--on-acc,#fff)] ${n ? 'omc-ink' : ''}`}>
          <CheckMark />
        </span>
      )}
      {p.on && n > 0 && (
        <span key={`s${n}`} className="omc-3d omc-stamp3 pointer-events-none absolute inset-0 z-[1] block">
          <Prism w={19} h={19} d={14} style={{ left: 0, top: 0 }} paint={(f) => [f === 'front' ? 'bg-[color-mix(in_srgb,var(--acc,#000)_55%,black)]' : f === 'back' ? 'bg-[var(--acc,#000)]' : f === 'top' || f === 'left' ? WALL_ACC : 'bg-[color-mix(in_srgb,var(--acc,#000)_45%,white)]']} />
        </span>
      )}
    </Hit>
  );
}

/** C5 · втиснута кнопка: піднята плитка з видимими стінками; натиснута — тоне врівень, з пружинкою, і фарбується */
function CkPress(p: Ctl) {
  return (
    <Hit {...p} role="checkbox" className="h-[24px] w-[24px] [perspective:90px] [perspective-origin:0_0]">
      <span className="absolute inset-0 bg-[#e6e6e6] shadow-[inset_0_1px_3px_rgba(0,0,0,.3)]" />
      <span className="omc-3d omc-tr absolute top-[2px] left-[2px] block h-5 w-5" style={{ transform: `translateZ(${p.on ? 0.5 : 6}px)`, transition: 'transform .3s cubic-bezier(.3,1.9,.45,1)' }}>
        <Prism
          w={20}
          h={20}
          d={8}
          style={{ left: 0, top: 0, transform: 'translateZ(-4px)' }}
          paint={(f) => (f === 'front' ? [`transition-colors duration-200 ${p.on ? FILL : 'bg-white shadow-[inset_0_0_0_1.5px_#555]'}`, p.on ? <CheckMark key="c" /> : null] : [p.on ? WALL_ACC : 'bg-[#8a8a8a]'])}
        />
      </span>
    </Hit>
  );
}

/** C6 · чорнило: рідина піднімається хвилею й заповнює квадрат, потім домальовується галочка; зняти — зливається */
function CkInk(p: Ctl) {
  const [n, setN] = useState(0);
  return (
    <Hit {...p} set={(v) => (p.set(v), setN(n + 1))} role="checkbox" className={`h-[22px] w-[22px] overflow-hidden border-[1.5px] transition-colors duration-300 ${p.on ? 'border-[var(--acc,#000)]' : 'border-[#9a9a9a]'}`}>
      <svg viewBox="0 0 19 19" className="absolute inset-0 h-full w-full" aria-hidden>
        <g className="omc-tr" style={{ transform: `translateY(${p.on ? -3 : 22}px)`, transition: `transform ${p.on ? '.55s cubic-bezier(.3,.9,.4,1)' : '.35s cubic-bezier(.5,0,.75,0)'}` }}>
          <path className="omc-wave" d="M-11 3q2.75-3 5.5 0t5.5 0t5.5 0t5.5 0t5.5 0t5.5 0V30H-11Z" style={{ fill: 'var(--acc,#000)' }} />
        </g>
      </svg>
      {p.on && (
        <span key={n} className="absolute inset-0 flex items-center justify-center text-[var(--on-acc,#fff)]">
          <svg viewBox="0 0 20 20" className="h-[15px] w-[15px]" aria-hidden>
            <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="square" className="omc-draw" style={{ animationDelay: '.38s' }} />
          </svg>
        </span>
      )}
    </Hit>
  );
}

/** R4 · ртутна крапля: R3 в обʼємі — крапля тягнеться до нового кола, хвіст відривається й наздоганяє; блиск і тінь */
function RadioMercury({ v, set }: { v: number; set: (i: number) => void }) {
  const id = `omc-goo-${useId().replace(/:/g, '')}`;
  const y = v * ROW;
  const ease = 'cubic-bezier(.45,0,.2,1)';
  return (
    <div className="relative">
      <svg width={20} height={OPTS.length * ROW} className="pointer-events-none absolute top-0 left-0 z-[1] overflow-visible drop-shadow-[0_2px_2px_rgba(0,0,30,.35)]" aria-hidden>
        <defs>
          <Goo id={id} />
        </defs>
        <g filter={`url(#${id})`} style={{ fill: 'var(--acc,#000)' }}>
          <circle cx={10} cy={ROW / 2} r={7} className="omc-tr" style={{ transform: `translateY(${y}px)`, transition: `transform .46s ${ease}` }} />
          <circle cx={10} cy={ROW / 2} r={5} className="omc-tr" style={{ transform: `translateY(${y}px)`, transition: `transform .46s ${ease} .12s` }} />
          <circle cx={10} cy={ROW / 2} r={3.5} className="omc-tr" style={{ transform: `translateY(${y}px)`, transition: `transform .46s ${ease} .2s` }} />
        </g>
        <ellipse cx={7.5} cy={ROW / 2 - 2.5} rx={2.2} ry={1.5} fill="#fff" opacity={0.8} className="omc-tr" style={{ transform: `translateY(${y}px)`, transition: `transform .46s ${ease}` }} />
      </svg>
      {OPTS.map((t, i) => (
        <RadioRow key={t} on={i === v} pick={() => set(i)} label={t}>
          <span className="h-5 w-5 rounded-full border-[1.5px] border-[#9a9a9a] bg-[#f4f4f4] shadow-[inset_0_1px_2px_rgba(0,0,0,.2)]" />
        </RadioRow>
      ))}
    </div>
  );
}

/** R5 · радіокнопки: опуклі круглі кнопки, як у старому радіоприймачі — натиснута фіксується внизу, попередня вистрибує */
function RadioDomes({ v, set }: { v: number; set: (i: number) => void }) {
  const [s, setS] = useState({ prev: -1, n: 0 });
  return (
    <div>
      {OPTS.map((t, i) => {
        const on = i === v;
        return (
          <RadioRow
            key={t}
            on={on}
            pick={() => {
              if (on) return;
              setS({ prev: v, n: s.n + 1 });
              set(i);
            }}
            label={t}
          >
            <span className="relative block h-[22px] w-[22px] rounded-full bg-[#d9d9d9] shadow-[inset_0_1px_2px_rgba(0,0,0,.35)]">
              <span
                key={i === s.prev ? s.n : 'k'}
                className={`omc-tr absolute inset-0 rounded-full transition-[translate,box-shadow,background] duration-100 ${i === s.prev ? 'omc-popup' : ''}`}
                style={
                  on
                    ? { translate: '0 2px', background: 'radial-gradient(circle at 38% 32%, color-mix(in srgb, var(--acc,#000) 35%, white), var(--acc,#000) 55%, color-mix(in srgb, var(--acc,#000) 65%, black))', boxShadow: '0 0 0 #000, inset 0 1px 2px rgba(0,0,0,.35)' }
                    : { translate: '0 -1px', background: 'radial-gradient(circle at 38% 32%, #fff, #e4e4e4 55%, #b8b8b8)', boxShadow: '0 3px 0 #8a8a8a, 0 4px 5px rgba(0,0,0,.25)' }
                }
              />
            </span>
          </RadioRow>
        );
      })}
    </div>
  );
}

function Liked({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute -top-3 right-0 z-[2] bg-[var(--acc,#000)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--on-acc,#fff)]">коло 1 · обрано</span>
      {children}
    </div>
  );
}

export function Controls2Board() {
  return (
    <Stage7>
      <style>{CSS}</style>
      <div className="w-[2220px] space-y-14 bg-[#f4f4f4] p-10">
        <Section title="Перемикачі" sub="ліворуч — обрані в колі 1, праворуч — нові, сміливіше в 3D">
          <Liked>
            <Demo name="S2 · клавіша" what="Коло 1: пласка гойдалка.">
              <Switches C={SwRocker} />
            </Demo>
          </Liked>
          <Liked>
            <Demo name="S3 · гумовий" what="Коло 1: повзунок тягнеться й сплющується.">
              <Switches C={SwSquash} />
            </Demo>
          </Liked>
          <Demo name="S5 · брусок" what="S2, але справжній брусок з товщиною в утиснутому гнізді: перекидається з пружиною, видно бокову стінку, увімкнений бік — акцентом.">
            <Switches C={SwSlab} />
          </Demo>
          <Demo name="S6 · желейний кубик" what="S3 в 3D: кубик їде доріжкою, тягнеться, хитається на ходу й сідає з пружинкою.">
            <Switches C={SwJelly} />
          </Demo>
          <Demo name="S7 · тумблер" what="Важіль на панелі, нахиленій від нас, — як на пульті. Перекидається з клацанням, тінь лягає з іншого боку, кінчик фарбується.">
            <Switches C={SwLever} />
          </Demo>
          <Demo name="S8 · ртуть" what="R3 у перемикачі: опукла крапля перетікає доріжкою, тягне хвіст і зливається назад. Колір — з сірого в акцент.">
            <Switches C={SwMercury} />
          </Demo>
        </Section>
        <Section title="Галочки" sub="кілька виборів">
          <Liked>
            <Demo name="C2 · штамп" what="Коло 1: заливка падає й пружинить.">
              <Checks C={CkStamp} />
            </Demo>
          </Liked>
          <Demo name="C4 · печатка" what="C2 у 3D: брусок-печатка опускається з-над екрана, тисне й піднімається — лишається відбиток з галочкою.">
            <Checks C={CkStamp3D} />
          </Demo>
          <Demo name="C5 · втиснута кнопка" what="Піднята плитка з видимими стінками; натиснута тоне врівень з пружинкою й фарбується.">
            <Checks C={CkPress} />
          </Demo>
          <Demo name="C6 · чорнило" what="Рідина піднімається хвилею й заповнює квадрат, потім домальовується галочка; зняти — зливається.">
            <Checks C={CkInk} />
          </Demo>
        </Section>
        <Section title="Круглий вибір" sub="один із кількох">
          <Liked>
            <Demo name="R3 · крапля" what="Коло 1: крапля тягнеться й відпускає.">
              <Radios R={RadioDrop} />
            </Demo>
          </Liked>
          <Demo name="R4 · ртуть" what="R3 в обʼємі: опукла крапля з блиском і тінню тягнеться до нового кола, хвіст відривається й наздоганяє, зливаючись.">
            <Radios R={RadioMercury} />
          </Demo>
          <Demo name="R5 · радіокнопки" what="Звідки назва «радіо»: опуклі кнопки старого приймача. Натиснута фіксується внизу й фарбується, попередня вистрибує.">
            <Radios R={RadioDomes} />
          </Demo>
        </Section>
      </div>
    </Stage7>
  );
}
