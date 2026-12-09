'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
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

@media (prefers-reduced-motion: reduce){.omc-t,.omc-t *{transition:none!important}.omc-squash,.omc-stamp,.omc-draw{animation:none!important;stroke-dashoffset:0}}
`;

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
function SwSquash(p: Ctl) {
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
function CkStamp(p: Ctl) {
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
