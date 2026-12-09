'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { medeoSans } from './fonts';
import { Glyph, type IconName } from './icons';
import { customVars, useAccent } from './wheel';

/**
 * Рух списків і категорій (09.12): списки вибору (країна, валюта), підказки пошуку й перемикання категорій.
 * Кожен варіант — живий телефон: клацайте, друкуйте, тисніть стрілки. Шрифт — Medeo, колір — з кола.
 */

const EASE = 'cubic-bezier(.2,.8,.2,1)';
export const MENUS_CSS = `
.om-menus, .om-menus .font-sans { font-family: var(--f-medeo), system-ui, sans-serif; font-feature-settings: 'ss03', 'ss04', 'ss05', 'ss06'; }
.om-menus [data-accent] { font-weight: 800; font-variation-settings: 'opsz' 32; letter-spacing: -0.035em; }
.om-menus .om-noscroll { scrollbar-width: none; }
.om-menus .om-noscroll::-webkit-scrollbar { display: none; }
.om-menus .om-chev { transition: rotate .22s ${EASE}; }
.om-menus [aria-expanded=true] .om-chev { rotate: 180deg; }

/* Список вибору, A — шторка: розгортається згори вниз, рядки доїжджають по черзі */
.om-curtain { clip-path: inset(0 0 100% 0); transition: clip-path .14s ease-in; pointer-events: none; }
.om-curtain[data-open] { clip-path: inset(0 0 -2px 0); transition: clip-path .24s ${EASE}; pointer-events: auto; }
.om-curtain li { opacity: 0; translate: 0 -6px; transition: opacity .1s, translate .1s; }
.om-curtain[data-open] li { opacity: 1; translate: 0 0; transition: opacity .18s, translate .24s ${EASE}; transition-delay: calc(var(--i) * 30ms + 50ms); }

/* B — аркуш знизу: як у системних списках телефона */
.om-dim { opacity: 0; transition: opacity .2s; pointer-events: none; }
.om-dim[data-open] { opacity: 1; pointer-events: auto; }
.om-sheet { translate: 0 100%; transition: translate .2s ease-in; }
.om-sheet[data-open] { translate: 0 0; transition: translate .34s cubic-bezier(.2,.9,.25,1); }

/* C — виростає з кнопки з легким перельотом */
.om-grow { transform-origin: top right; scale: .7 .4; opacity: 0; transition: scale .14s ease-in, opacity .12s; pointer-events: none; }
.om-grow[data-open] { scale: 1; opacity: 1; transition: scale .3s cubic-bezier(.3,1.35,.5,1), opacity .12s; pointer-events: auto; }
.om-grow li { opacity: 0; transition: opacity .08s; }
.om-grow[data-open] li { opacity: 1; transition: opacity .2s; transition-delay: calc(var(--i) * 25ms + 90ms); }

/* Значення на кнопці котиться вгору, як цифри ціни */
@keyframes om-roll { from { translate: 0 70%; opacity: 0; } to { translate: 0 0; opacity: 1; } }
.om-roll { display: inline-block; animation: om-roll .26s ${EASE} both; }

/* Підказки: висота стежить за вмістом, рядки піднімаються по черзі; плашка вибору їздить */
.om-suggest { transition: height .2s ${EASE}; }
@keyframes om-rise { from { translate: 0 6px; opacity: 0; } to { translate: 0 0; opacity: 1; } }
.om-rise { animation: om-rise .2s ${EASE} both; animation-delay: calc(var(--i) * 22ms); }
.om-hl { transition: translate .16s ${EASE}, height .16s ${EASE}, opacity .12s; }
.om-collapse { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .28s ${EASE}, opacity .2s; }
.om-collapse > * { min-height: 0; overflow: hidden; }
.om-collapse:not([data-shut]) { position: relative; z-index: 20; }
.om-collapse:not([data-shut]) > * { overflow: visible; animation: om-clip .28s; }
@keyframes om-clip { from, to { overflow: hidden; } }
.om-collapse[data-shut] { grid-template-rows: 0fr; opacity: 0; }
.om-cancel { max-width: 0; opacity: 0; transition: max-width .28s ${EASE}, opacity .18s; overflow: hidden; }
.om-cancel[data-open] { max-width: 120px; opacity: 1; }
.om-scan { max-width: 56px; transition: max-width .28s ${EASE}, opacity .18s, margin .28s ${EASE}; overflow: hidden; }
.om-scan[data-shut] { max-width: 0; opacity: 0; margin-left: -8px; }

/* Категорії: сітка товарів їде в бік перемикання, картки — з невеликою чергою */
@keyframes om-in-r { from { translate: 28px 0; opacity: 0; } to { translate: 0 0; opacity: 1; } }
@keyframes om-in-l { from { translate: -28px 0; opacity: 0; } to { translate: 0 0; opacity: 1; } }
@keyframes om-out-l { to { translate: -28px 0; opacity: 0; } }
@keyframes om-out-r { to { translate: 28px 0; opacity: 0; } }
.om-card-in[data-dir='1'] { animation: om-in-r .3s ${EASE} both; animation-delay: calc(var(--i) * 35ms + 60ms); }
.om-card-in[data-dir='-1'] { animation: om-in-l .3s ${EASE} both; animation-delay: calc(var(--i) * 35ms + 60ms); }
.om-card-out[data-dir='1'] { animation: om-out-l .16s ease-in both; }
.om-card-out[data-dir='-1'] { animation: om-out-r .16s ease-in both; }
.om-slide { transition: translate .32s cubic-bezier(.3,1.15,.4,1), width .32s cubic-bezier(.3,1.15,.4,1); }
.om-fill { transition: clip-path .38s ${EASE}; }
.om-fill[data-off] { transition: clip-path .2s ease-in; }
.om-chip-text { transition: color .14s; }
/* Друге коло категорій */
.om-finder { transition: translate .36s cubic-bezier(.3,1.45,.5,1), width .36s cubic-bezier(.3,1.45,.5,1); }
@keyframes om-blink { 0%, 100% { opacity: 1; } 40% { opacity: .25; } }
.om-finder-c { animation: om-blink .36s ease-out; }
.om-weight { transition: font-weight .32s ${EASE}, color .2s, font-size .32s ${EASE}; }
.om-reveal { display: grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns .32s ${EASE}, opacity .16s; }
.om-reveal > span { min-width: 0; overflow: hidden; }
.om-reveal[data-on] { grid-template-columns: 1fr; opacity: 1; transition: grid-template-columns .32s ${EASE}, opacity .22s .1s; }
.om-flip { transform-style: preserve-3d; transition: transform .5s cubic-bezier(.3,1.25,.5,1); }
.om-face { backface-visibility: hidden; }
/* Третє коло: нескінченна стрічка — усе їде разом, вибрана наливається */
.om-loop { transition: transform .44s cubic-bezier(.3,1.08,.4,1), font-weight .34s ${EASE}, font-size .34s ${EASE}, color .2s, opacity .3s, filter .3s; }

@media (prefers-reduced-motion: reduce) {
  .om-menus *, .om-menus *::before { transition-duration: 0s !important; transition-delay: 0s !important; animation: none !important; }
}
`;

const G = ({ name, size = 18, className = '' }: { name: IconName; size?: number; className?: string }) => <Glyph name={name} size={size} v={2} live className={className} />;
const ru = (v: number) => `${v.toFixed(2).replace('.', ',')} ₴`;

type Opt = { id: string; label: string; short: string; note?: string; off?: boolean };
export const COUNTRIES: Opt[] = [
  { id: 'UA', label: 'Україна', short: 'UA', note: '9 мереж' },
  { id: 'DE', label: 'Німеччина', short: 'DE', note: '5 мереж' },
  { id: 'PL', label: 'Польща', short: 'PL', note: 'скоро', off: true },
];
export const CURRENCIES: Opt[] = [
  { id: 'UAH', label: 'Гривня', short: '₴', note: 'UAH' },
  { id: 'EUR', label: 'Євро', short: '€', note: 'EUR' },
];

/** Телефон-рамка */
function Phone({ name, how, chosen, children }: { name: string; how: string; chosen?: boolean; children: ReactNode }) {
  return (
    <div className="w-[390px] space-y-2">
      <div className="flex items-center gap-2 text-[15px] font-semibold">
        {name}
        {chosen && <span className="bg-[#111] px-1.5 text-[11px] text-white">обрано 09.12</span>}
      </div>
      <div className="h-10 text-[12px] leading-snug text-[#767676]">{how}</div>
      <div className="relative h-[600px] overflow-hidden bg-white shadow-[0_0_0_1px_#cfcfcf]">{children}</div>
    </div>
  );
}

/** Закрити по кліку поза елементом і по Esc */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const key = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open, close]);
  return ref;
}

type Kind = 'curtain' | 'sheet' | 'grow';

function OptionRows({ opts, value, pick, kind }: { opts: Opt[]; value: string; pick: (id: string) => void; kind: Kind }) {
  return (
    <ul role="listbox">
      {opts.map((o, i) => {
        const on = o.id === value;
        return (
          <li key={o.id} style={{ '--i': i } as CSSProperties} role="option" aria-selected={on} aria-disabled={o.off}>
            <button
              type="button"
              data-no-pan
              disabled={o.off}
              onClick={() => pick(o.id)}
              className={`flex w-full items-center gap-3 text-left ${kind === 'sheet' ? 'h-14 px-5 text-[16px]' : 'h-11 px-3.5 text-[14px]'} ${o.off ? 'text-[#a0a0a0]' : 'hover:bg-[var(--acc-tint,#f2f2f2)]'} ${on ? 'font-semibold text-[var(--acc-text,#111)]' : ''}`}
            >
              <span className="w-6 text-center tabular-nums">{o.short}</span>
              <span className="flex-1">{o.label}</span>
              <span className="text-[12px] font-normal text-[#8a8a8a]">{o.note}</span>
              <span className="w-5">{on && <G name="check" size={18} />}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Кнопка-перемикач у шапці з випадним списком одного з трьох видів */
export function Select({ kind, icon, title, opts, sheetHost, small }: { kind: Kind; icon: IconName; title: string; opts: Opt[]; sheetHost?: boolean; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(opts[0].id);
  const close = () => setOpen(false);
  const ref = useDismiss(open && kind !== 'sheet', close);
  const cur = opts.find((o) => o.id === value) ?? opts[0];
  const pick = (id: string) => {
    setValue(id);
    setOpen(false);
  };
  const trigger = (
    <button
      type="button"
      data-no-pan
      aria-expanded={open}
      aria-haspopup="listbox"
      title={title}
      onClick={() => setOpen((v) => !v)}
      className={`relative z-20 flex items-center gap-1.5 border bg-white transition-colors ${small ? 'h-8 px-2 text-[12px]' : 'h-9 px-2.5 text-[14px]'} ${open ? 'border-[var(--acc,#111)]' : 'border-[#cfcfcf]'}`}
    >
      <G name={icon} size={small ? 14 : 16} />
      <span className="inline-block min-w-[1.4em] overflow-hidden text-center">
        <span key={value} className="om-roll">
          {cur.short}
        </span>
      </span>
      <G name="down" size={small ? 12 : 14} className="om-chev" />
    </button>
  );
  if (kind === 'sheet')
    return (
      <>
        {trigger}
        {sheetHost !== false && (
          <>
            <div className="om-dim absolute inset-0 z-30 bg-[rgba(0,0,0,.32)]" data-open={open || undefined} onClick={close} data-no-pan />
            <div className="om-sheet absolute inset-x-0 bottom-0 z-40 bg-white pb-4" data-open={open || undefined}>
              <div className="mx-auto mt-2.5 mb-1 h-1 w-10 bg-[#d6d6d6]" />
              <div className="flex items-center justify-between px-5 py-3">
                <span data-accent className="text-[20px]">
                  {title}
                </span>
                <button type="button" data-no-pan onClick={close} aria-label="Закрити" className="p-1">
                  <G name="close" size={20} />
                </button>
              </div>
              <OptionRows opts={opts} value={value} pick={pick} kind="sheet" />
            </div>
          </>
        )}
      </>
    );
  return (
    <div ref={ref} className="relative">
      {trigger}
      <div
        className={`${kind === 'curtain' ? 'om-curtain top-[calc(100%-1px)]' : 'om-grow top-[calc(100%+6px)]'} absolute right-0 z-10 w-[230px] border border-[var(--acc,#111)] bg-white ${kind === 'grow' ? 'shadow-[0_8px_24px_rgba(0,0,0,.12)]' : ''}`}
        data-open={open || undefined}
      >
        <div className="px-3.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-wide text-[#8a8a8a] uppercase">{title}</div>
        <OptionRows opts={opts} value={value} pick={pick} kind={kind} />
      </div>
    </div>
  );
}

const CATS = ['Усе', 'Молочне', 'Напої', 'Солодощі', 'Бакалія', 'Фрукти й овочі', 'Побут'];

function Header({ kind }: { kind?: Kind }) {
  return (
    <div className="flex items-center justify-between px-4 pt-4 pb-3">
      <span data-accent className="text-[22px]">
        OnniMart
      </span>
      <span className="flex items-center gap-1.5">
        {kind ? (
          <>
            <Select kind={kind} icon="flag" title="Країна" opts={COUNTRIES} />
            <Select kind={kind} icon="currency" title="Валюта" opts={CURRENCIES} />
          </>
        ) : (
          <>
            <span className="flex h-9 items-center gap-1.5 border border-[#cfcfcf] px-2.5 text-[14px]">
              <G name="flag" size={16} />
              UA
            </span>
            <span className="flex h-9 items-center gap-1.5 border border-[#cfcfcf] px-2.5 text-[14px]">
              <G name="currency" size={16} />₴
            </span>
          </>
        )}
        <span className="ml-1">
          <G name="bell" size={24} />
        </span>
      </span>
    </div>
  );
}

const SearchBox = () => (
  <div className="flex gap-2 px-4">
    <div className="flex h-11 flex-1 items-center gap-2 border border-[#9a9a9a] px-3 text-[15px] text-[#8a8a8a]">
      <G name="search" size={18} />
      Пошук товару або бренду
    </div>
    <span className="grid size-11 place-items-center bg-[var(--acc,#111)] text-[var(--on-acc,#fff)]">
      <G name="scan" size={20} />
    </span>
  </div>
);

const StaticChips = () => (
  <div className="om-noscroll flex gap-2 overflow-x-auto px-4 pt-4">
    {CATS.map((c, i) => (
      <span key={c} className={`shrink-0 border px-3 py-1.5 text-[14px] ${i === 0 ? 'border-[var(--acc,#111)] bg-[var(--acc,#111)] text-[var(--on-acc,#fff)]' : 'border-[#cfcfcf]'}`}>
        {c}
      </span>
    ))}
  </div>
);

/* ——— Пошук ——— */

/** alt — як шукають українською: «кола» має знайти Coca-Cola */
type Item = { name: string; price: number; chains: number; alt?: string };
const ITEMS: Item[] = [
  { name: 'Coca-Cola Zero 0,5 л', price: 31.49, chains: 3, alt: 'кока-кола зеро' },
  { name: 'Coca-Cola 1,5 л', price: 52.9, chains: 3, alt: 'кока-кола' },
  { name: 'Молоко Галичина 2,5% 870 г', price: 42.9, chains: 2 },
  { name: 'Молоко Яготинське 2,6% 900 г', price: 45.5, chains: 3 },
  { name: 'Кефір Яготинський 1% 900 г', price: 39.7, chains: 2 },
  { name: 'Шоколад Milka молочний 90 г', price: 54.99, chains: 3, alt: 'мілка' },
  { name: 'Гречка Хуторок 1 кг', price: 57.5, chains: 2 },
  { name: 'Кава Lavazza Crema e Gusto 250 г', price: 239, chains: 3, alt: 'лавацца' },
  { name: 'Кавун, 1 кг', price: 14.9, chains: 1 },
];
const RECENT = ['кола зеро', 'молоко 2,5', 'гречка'];

/** Збіг виділено, решта — сіра */
function Hit({ text, q }: { text: string; q: string }) {
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return <span>{text}</span>;
  return (
    <span className="text-[#555]">
      {text.slice(0, at)}
      <span className="font-semibold text-[#111]">{text.slice(at, at + q.length)}</span>
      {text.slice(at + q.length)}
    </span>
  );
}

/** Вміст підказок із плашкою, що їздить за стрілками й наведенням */
function Suggest({ q, active, setActive, choose }: { q: string; active: number; setActive: (i: number) => void; choose: (s: string) => void }) {
  const query = q.trim();
  const items = query ? ITEMS.filter((it) => `${it.name} ${it.alt ?? ''}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5) : [];
  const cats = query ? CATS.slice(1).filter((c) => c.toLowerCase().includes(query.toLowerCase())) : [];
  const rows: { key: string; node: ReactNode; pick: string }[] = query
    ? [
        ...items.map((it) => ({
          key: it.name,
          pick: it.name,
          node: (
            <>
              <span className="grid size-9 shrink-0 place-items-center bg-[#f2f2f2] text-[10px] text-[#9a9a9a]">фото</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px]">
                  <Hit text={it.name} q={query} />
                </span>
                <span className="block text-[12px] text-[#767676] tabular-nums">
                  від <b className="font-semibold text-[#111]">{ru(it.price)}</b> · {it.chains} {it.chains === 1 ? 'мережа' : 'мережі'}
                </span>
              </span>
            </>
          ),
        })),
        ...cats.map((c) => ({
          key: 'cat-' + c,
          pick: c,
          node: (
            <>
              <span className="grid size-9 shrink-0 place-items-center text-[#555]">
                <G name="catalog" size={18} />
              </span>
              <span className="flex-1 text-[14px]">
                <Hit text={c} q={query} /> <span className="text-[12px] text-[#8a8a8a]">· категорія</span>
              </span>
            </>
          ),
        })),
      ]
    : RECENT.map((r) => ({
        key: 'r-' + r,
        pick: r,
        node: (
          <>
            <span className="grid size-9 shrink-0 place-items-center text-[#767676]">
              <G name="clock" size={18} />
            </span>
            <span className="flex-1 text-[14px]">{r}</span>
            <G name="next" size={16} className="text-[#9a9a9a]" />
          </>
        ),
      }));
  const list = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ top: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = list.current?.querySelectorAll<HTMLElement>('[data-row]')[active];
    setBar(el ? { top: el.offsetTop, h: el.offsetHeight } : null);
  }, [active, q]);
  return (
    <div className="pb-2">
      <div className="px-4 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-[#8a8a8a] uppercase">{query ? (rows.length ? 'Збіги' : '') : 'Нещодавні'}</div>
      {query && !rows.length && <div className="om-rise px-4 py-4 text-[14px] text-[#555]">Нічого не знайшли за «{query}». Спробуйте коротше слово або штрихкод.</div>}
      <div ref={list} className="relative" onPointerLeave={() => setActive(-1)}>
        <div
          aria-hidden
          className="om-hl pointer-events-none absolute inset-x-0 top-0 border-l-[3px] border-[var(--acc,#111)] bg-[var(--acc-tint,#f2f2f2)]"
          style={{ translate: `0 ${bar?.top ?? 0}px`, height: bar?.h ?? 0, opacity: bar ? 1 : 0 }}
        />
        {rows.map((r, i) => (
          <button
            key={r.key}
            type="button"
            data-row
            data-no-pan
            onPointerEnter={() => setActive(i)}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => choose(r.pick)}
            className="om-rise relative flex w-full items-center gap-3 px-4 py-1.5 text-left"
            style={{ '--i': i } as CSSProperties}
          >
            {r.node}
          </button>
        ))}
      </div>
      {!query && (
        <div className="om-rise px-4 pt-3" style={{ '--i': 3 } as CSSProperties}>
          <div className="pb-2 text-[11px] font-semibold tracking-wide text-[#8a8a8a] uppercase">Часто шукають</div>
          <div className="flex flex-wrap gap-2">
            {['кава', 'молоко', 'вода 6 л', 'яйця'].map((t) => (
              <button key={t} type="button" data-no-pan onPointerDown={(e) => e.preventDefault()} onClick={() => choose(t)} className="border border-[#cfcfcf] px-2.5 py-1 text-[13px] hover:border-[#111]">
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Висота, що плавно йде за вмістом */
function AutoHeight({ children, className = '' }: { children: ReactNode; className?: string }) {
  const inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number>(0);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // ResizeObserver приходить лише з кадром; заміряємо й одразу після кожного рендеру вмісту
  useLayoutEffect(() => {
    const now = inner.current?.offsetHeight ?? 0;
    if (now !== h) setH(now);
  }, [children, h]);
  return (
    <div className={`om-suggest overflow-hidden ${className}`} style={{ height: h }}>
      <div ref={inner}>{children}</div>
    </div>
  );
}

function useSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const onKey = (e: KeyboardEvent<HTMLInputElement>, count: () => number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = count();
      if (!n) return;
      setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % n : (a - 1 + n) % n));
    } else if (e.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    }
  };
  const choose = (s: string) => {
    setQ(s);
    setActive(-1);
    input.current?.focus();
  };
  const set = (v: string) => {
    setQ(v);
    setActive(-1);
  };
  return { q, set, open, setOpen, active, setActive, input, onKey, choose };
}

const rowCount = (host: HTMLElement | null) => host?.querySelectorAll('[data-row]').length ?? 0;

/** A — підказки під полем: поле обводиться акцентом, панель росте за вмістом */
function SearchAttached() {
  const { q, set, open, setOpen, active, setActive, input, onKey, choose } = useSearch();
  const host = useRef<HTMLDivElement>(null);
  const wrap = useDismiss(open, () => setOpen(false));
  return (
    <Phone name="A · Під полем" how="Панель прилягає до поля й росте за вмістом (0,2 с); рядки піднімаються по черзі; ↑↓ і наведення возять плашку.">
      <Header />
      <div ref={wrap} className="relative z-10 px-4">
        <div className={`flex h-11 items-center gap-2 border px-3 transition-colors ${open ? 'border-[var(--acc,#111)]' : 'border-[#9a9a9a]'}`}>
          <G name="search" size={18} />
          <input
            ref={input}
            data-no-pan
            value={q}
            onChange={(e) => set(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => onKey(e, () => rowCount(host.current))}
            placeholder="Пошук товару або бренду"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#8a8a8a]"
          />
          {q && (
            <button type="button" data-no-pan aria-label="Очистити" onPointerDown={(e) => e.preventDefault()} onClick={() => set('')}>
              <G name="close" size={16} />
            </button>
          )}
        </div>
        <div ref={host} className={`absolute inset-x-4 top-[calc(100%-1px)] border-x border-b bg-white transition-colors ${open ? 'border-[var(--acc,#111)]' : 'border-transparent'}`}>
          <AutoHeight>{open && <Suggest q={q} active={active} setActive={setActive} choose={choose} />}</AutoHeight>
        </div>
      </div>
      <StaticChips />
      <Grid items={GOODS['Усе']} />
    </Phone>
  );
}

/** B — на весь екран: шапка й категорії згортаються, поле піднімається, сканер поступається «Скасувати» */
/**
 * Пошук «на весь екран» (обрано 09.12): шапка згортається, поле стає вгору, сканер поступається «Скасувати»,
 * а замість сторінки — підказки. header — що згортати, children — що підказки заступають.
 * bleed — коли обгортка вже має відступи 16 px: підказки тоді виходять на всю ширину.
 */
export function SearchShell({ header, children, bleed }: { header: ReactNode; children: ReactNode; bleed?: boolean }) {
  const { q, set, open, setOpen, active, setActive, input, onKey, choose } = useSearch();
  const host = useRef<HTMLDivElement>(null);
  const cancel = () => {
    set('');
    setOpen(false);
    input.current?.blur();
  };
  return (
    <>
      <div className="om-collapse" data-shut={open || undefined}>
        <div>{header}</div>
      </div>
      <div className={`flex gap-2 transition-[padding] duration-300 ${bleed ? '' : 'px-4'} ${open ? 'pt-4' : ''}`}>
        <div className={`flex h-11 flex-1 items-center gap-2 border px-3 transition-colors ${open ? 'border-[var(--acc,#111)]' : 'border-[#9a9a9a]'}`}>
          <G name="search" size={18} />
          <input
            ref={input}
            data-no-pan
            value={q}
            onChange={(e) => set(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => onKey(e, () => rowCount(host.current))}
            placeholder="Пошук товару або бренду"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#8a8a8a]"
          />
        </div>
        <span className="om-scan grid size-11 shrink-0 place-items-center bg-[var(--acc,#111)] text-[var(--on-acc,#fff)]" data-shut={open || undefined}>
          <G name="scan" size={20} />
        </span>
        <button type="button" data-no-pan className="om-cancel shrink-0 text-[15px] font-semibold whitespace-nowrap text-[var(--acc-text,#111)]" data-open={open || undefined} onClick={cancel}>
          Скасувати
        </button>
      </div>
      {open ? (
        <div ref={host} className={`om-rise min-h-[480px] ${bleed ? '-mx-4' : ''}`}>
          <Suggest q={q} active={active} setActive={setActive} choose={choose} />
        </div>
      ) : (
        children
      )}
    </>
  );
}

function SearchFull() {
  return (
    <Phone chosen name="B · На весь екран" how="Шапка й категорії згортаються (0,28 с), поле стає вгору; сканер поступається «Скасувати»; підказки займають екран.">
      <SearchShell header={<Header />}>
        <StaticChips />
        <Grid items={GOODS['Усе']} />
      </SearchShell>
    </Phone>
  );
}

/* ——— Категорії ——— */

const GOODS: Record<string, [string, number][]> = {
  Усе: [
    ['Coca-Cola Zero 0,5 л', 31.49],
    ['Молоко Галичина 2,5%', 42.9],
    ['Шоколад Milka 90 г', 54.99],
    ['Гречка Хуторок 1 кг', 57.5],
  ],
  Молочне: [
    ['Молоко Галичина 2,5%', 42.9],
    ['Кефір Яготинський 1%', 39.7],
    ['Сир кисломолочний 5%', 72.4],
    ['Йогурт Активіа 1,5%', 27.9],
  ],
  Напої: [
    ['Coca-Cola Zero 0,5 л', 31.49],
    ['Вода Моршинська 1,5 л', 24.9],
    ['Сік Sandora 0,95 л', 58.9],
    ['Кава Lavazza 250 г', 239],
  ],
  Солодощі: [
    ['Шоколад Milka 90 г', 54.99],
    ['Печиво Марія 155 г', 21.9],
    ['Цукерки Рошен 200 г', 89.9],
    ['Вафлі Артек 71 г', 16.5],
  ],
  Бакалія: [
    ['Гречка Хуторок 1 кг', 57.5],
    ['Рис Жменька 1 кг', 64.9],
    ['Борошно Київмлин 1 кг', 29.9],
    ['Олія Щедрий Дар 0,85 л', 62.4],
  ],
  'Фрукти й овочі': [
    ['Банани, 1 кг', 64.9],
    ['Яблука Голден, 1 кг', 39.9],
    ['Картопля, 1 кг', 19.9],
    ['Кавун, 1 кг', 14.9],
  ],
  Побут: [
    ['Папір туалетний 8 шт.', 89.9],
    ['Засіб для посуду 500 мл', 49.9],
    ['Губки кухонні 5 шт.', 29.9],
    ['Пакети для сміття 35 л', 39.9],
  ],
};

function Card({ name, price }: { name: string; price: number }) {
  return (
    <div className="space-y-1.5">
      <div className="grid aspect-square place-items-center bg-[#f2f2f2] text-[11px] text-[#9a9a9a]">фото</div>
      <div className="truncate text-[13px] leading-snug">{name}</div>
      <div className="text-[16px] font-bold tabular-nums">{ru(price)}</div>
    </div>
  );
}

function Grid({ items }: { items: [string, number][] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-4 pt-5">
      {items.map(([n, p]) => (
        <Card key={n} name={n} price={p} />
      ))}
    </div>
  );
}

/** Сітка, що змінюється в бік перемикання: стара відходить, нова заходить картками по черзі */
function SwitchGrid({ cat, dir }: { cat: string; dir: number }) {
  const [shown, setShown] = useState({ cat, prev: null as string | null, n: 0 });
  if (shown.cat !== cat) setShown({ cat, prev: shown.cat, n: shown.n + 1 });
  const min = Math.min(...GOODS[cat].map(([, p]) => p));
  return (
    <>
      <div className="flex items-baseline justify-between px-4 pt-4 text-[13px] text-[#767676] tabular-nums">
        <span className="inline-block overflow-hidden">
          <span key={cat} className="om-roll">
            {count(cat)} товарів
          </span>
        </span>
        <span className="inline-block overflow-hidden">
          <span key={cat} className="om-roll">
            найнижча <b className="font-semibold text-[#111]">{ru(min)}</b>
          </span>
        </span>
      </div>
      <div className="relative">
        {shown.prev && (
          <div key={'out' + shown.n} className="pointer-events-none absolute inset-x-0 top-0" onAnimationEnd={() => setShown((s) => ({ ...s, prev: null }))}>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-4 pt-3">
              {GOODS[shown.prev].map(([n, p]) => (
                <div key={n} className="om-card-out" data-dir={dir}>
                  <Card name={n} price={p} />
                </div>
              ))}
            </div>
          </div>
        )}
        <div key={'in' + shown.n} className="grid grid-cols-2 gap-x-3 gap-y-4 px-4 pt-3">
          {GOODS[cat].map(([n, p], i) => (
            <div key={n} className={shown.n ? 'om-card-in' : ''} data-dir={dir} style={{ '--i': i } as CSSProperties}>
              <Card name={n} price={p} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

type Switch = 'slide' | 'ink' | 'fill' | 'finder' | 'finder2' | 'weight' | 'reveal' | 'flip';

const count = (c: string) => GOODS[c].length * 32;

/** Стрічка категорій із трьома видами перемикання */
function Categories({ kind }: { kind: Switch }) {
  const [cur, setCur] = useState(0);
  const [dir, setDir] = useState(1);
  const [tap, setTap] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const row = useRef<HTMLDivElement>(null);
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const [geo, setGeo] = useState({ l: 0, w: 0, total: 0 });
  useLayoutEffect(() => {
    const el = chips.current[cur];
    if (!el || !row.current) return;
    setGeo({ l: el.offsetLeft, w: el.offsetWidth, total: row.current.scrollWidth });
    // ширина вибраної змінюється в «насиченості» й «розкритті» — заміряємо ще раз, коли рух скінчився
    const late = setTimeout(() => setGeo({ l: el.offsetLeft, w: el.offsetWidth, total: row.current?.scrollWidth ?? 0 }), 360);
    row.current.scrollTo({ left: Math.max(0, el.offsetLeft - 48), behavior: 'smooth' });
    return () => clearTimeout(late);
  }, [cur]);
  const choose = (i: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (i === cur) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTap({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
    setDir(i > cur ? 1 : -1);
    setCur(i);
  };
  const lead = '.18s cubic-bezier(.3,.9,.4,1)';
  const trail = '.26s cubic-bezier(.3,.9,.4,1) .08s';
  return (
    <>
      <div ref={row} className="om-noscroll relative flex gap-2 overflow-x-auto px-4 pt-4 pb-1">
        {kind === 'slide' && (
          <span aria-hidden className="om-slide absolute top-4 left-0 h-[calc(100%-1.25rem)] bg-[var(--acc,#111)]" style={{ translate: `${geo.l}px 0`, width: geo.w }} />
        )}
        {(kind === 'finder' || kind === 'finder2') && (
          // Рамка видошукача, як у сканера: чотири кути перестрибують на нову категорію з перельотом і блимають
          // finder2 — тісніша рамка: обіймає сам текст, кути менші (6 px)
          <span
            aria-hidden
            className="om-finder pointer-events-none absolute"
            style={kind === 'finder2' ? { top: 19, left: 6, height: 26, width: geo.w - 12, translate: `${geo.l}px 0` } : { top: 11, left: -5, height: 42, width: geo.w + 10, translate: `${geo.l}px 0` }}
          >
            <span key={cur} className={cur ? 'om-finder-c absolute inset-0' : 'absolute inset-0'}>
              {['top-0 left-0 border-t-2 border-l-2', 'top-0 right-0 border-t-2 border-r-2', 'bottom-0 left-0 border-b-2 border-l-2', 'right-0 bottom-0 border-r-2 border-b-2'].map((c) => (
                <span key={c} className={`absolute ${kind === 'finder2' ? 'size-1.5' : 'size-2.5'} border-[var(--acc,#111)] ${c}`} />
              ))}
            </span>
          </span>
        )}
        {kind === 'ink' && (
          <span
            aria-hidden
            className="absolute bottom-0 h-[3px] bg-[var(--acc,#111)]"
            style={{ left: geo.l, right: geo.total - geo.l - geo.w, transition: dir > 0 ? `right ${lead}, left ${trail}` : `left ${lead}, right ${trail}` }}
          />
        )}
        {CATS.map((c, i) => {
          const on = i === cur;
          return (
            <button
              key={c}
              ref={(el) => {
                chips.current[i] = el;
              }}
              type="button"
              data-no-pan
              aria-pressed={on}
              onPointerDown={(e) => choose(i, e)}
              className={`relative shrink-0 px-3 py-1.5 text-[14px] ${kind === 'flip' ? '[perspective:400px]' : 'overflow-hidden'} ${
                kind === 'ink' || kind === 'finder' || kind === 'finder2' || kind === 'weight' || kind === 'flip'
                  ? 'border border-transparent'
                  : `border ${on && kind === 'slide' ? 'border-transparent' : on && kind !== 'reveal' ? 'border-[var(--acc,#111)]' : on ? 'border-[#111]' : 'border-[#cfcfcf]'}`
              }`}
            >
              {kind === 'flip' ? (
                // Табло: категорія перевертається, як пластинка на вокзальному табло; зворот — у колір акценту
                <span className="om-flip absolute inset-0" style={{ transform: on ? 'rotateX(-180deg)' : 'none' }}>
                  <span className="om-face absolute inset-0 grid place-items-center border border-[#cfcfcf] bg-white text-[#333]">{c}</span>
                  <span className="om-face absolute inset-0 grid place-items-center bg-[var(--acc,#111)] text-[var(--on-acc,#fff)] [transform:rotateX(180deg)]">{c}</span>
                </span>
              ) : null}
              {kind === 'flip' && <span className="invisible">{c}</span>}
              {kind === 'weight' && (
                // Змінна насиченість Medeo: вибрана наливається до 800, решта тоншає й сіріє — сусіди розсуваються
                <span className="om-weight relative" style={{ fontWeight: on ? 800 : 400, fontSize: on ? 16 : 14, color: on ? 'var(--acc-text,#111)' : '#8a8a8a' }}>
                  {c}
                </span>
              )}
              {kind === 'reveal' && (
                // Вибрана розкривається й показує, скільки в ній товарів
                <span className="relative flex items-center">
                  <span className={on ? 'font-semibold' : 'text-[#333]'}>{c}</span>
                  <span className="om-reveal" data-on={on || undefined}>
                    <span className="pl-2 text-[12px] whitespace-nowrap text-[var(--acc-text,#111)] tabular-nums">{count(c)}</span>
                  </span>
                </span>
              )}
              {kind === 'fill' && (
                <span
                  aria-hidden
                  className="om-fill absolute inset-0 bg-[var(--acc,#111)]"
                  data-off={on ? undefined : ''}
                  style={{ clipPath: on ? `circle(150% at ${tap.x}% ${tap.y}%)` : 'circle(0% at 50% 50%)' }}
                />
              )}
              {(kind === 'slide' || kind === 'ink' || kind === 'fill' || kind === 'finder' || kind === 'finder2') && (
                <span
                  className={`om-chip-text relative ${on ? (kind === 'ink' || kind === 'finder' || kind === 'finder2' ? 'font-semibold text-[var(--acc-text,#111)]' : 'text-[var(--on-acc,#fff)]') : 'text-[#333]'}`}
                  style={{ transitionDelay: on && kind !== 'ink' && kind !== 'finder' && kind !== 'finder2' ? '.08s' : '0s' }}
                >
                  {c}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <SwitchGrid cat={CATS[cur]} dir={dir} />
    </>
  );
}

/**
 * Нескінченна стрічка: вибрана категорія завжди посередині, решта йде по колу в обидва боки.
 * arc — стрічка вигинається вгору, як низ великого кола: краї злегка піднімаються й нахиляються;
 * blur — стрічка рівна, краї розмиваються й тануть. Насиченість — як у E: вибрана 800, решта 400.
 * Перетягування пальцем: стрічка їде за пальцем, категорія, що опинилась посередині, наливається одразу.
 */
export function LoopCats({
  mode,
  cats = CATS,
  onPick,
  grid = true,
  initial = 0,
}: {
  mode: 'arc' | 'blur';
  cats?: string[];
  onPick?: (cat: string, dir: number) => void;
  grid?: boolean;
  /** з якої категорії почати — щоб стрічка пам'ятала вибір, коли її знову показують */
  initial?: number;
}) {
  const n = cats.length;
  const [cur, setCur] = useState(initial);
  const [dir, setDir] = useState(1);
  const meas = useRef<HTMLDivElement>(null);
  const [w, setW] = useState<{ norm: number[]; sel: number[] } | null>(null);
  const [from, setFrom] = useState(initial);
  // Перетягування: зсув стрічки від пальця; null — не тягнуть
  const [drag, setDrag] = useState<number | null>(null);
  const grab = useRef<{ x0: number; base: number; id: number; moved: boolean; scale: number } | null>(null);
  useLayoutEffect(() => {
    const read = () => {
      const el = meas.current;
      if (!el) return;
      const spans = [...el.children] as HTMLElement[];
      setW({ norm: spans.slice(0, n).map((x) => x.offsetWidth), sel: spans.slice(n).map((x) => x.offsetWidth) });
    };
    read();
    void document.fonts.ready.then(read);
  }, [n]);
  // Зсув кожної категорії від вибраної — найкоротшим шляхом по колу
  const offsOf = (c: number) =>
    cats.map((_, i) => {
      let k = (i - c + n) % n;
      if (k > n / 2) k -= n;
      return k;
    });
  const offs = offsOf(cur);
  const before = offsOf(from);
  const gap = 22;
  const pos = (k: number) => {
    if (!w) return 0;
    const wid = (j: number) => (j === cur ? w.sel[j] : w.norm[j]);
    let x = 0;
    for (let s = 1; s <= Math.abs(k); s++) {
      const a = (cur + (k > 0 ? s - 1 : -(s - 1)) + n) % n;
      const b = (cur + (k > 0 ? s : -s) + n) % n;
      x += wid(a) / 2 + gap + wid(b) / 2;
    }
    return k < 0 ? -x : x;
  };
  // Категорія, що перескочила з одного краю на інший, переїжджає без анімації — інакше пролетіла б через усю стрічку
  const jumped = offs.map((k, i) => Math.abs(k - before[i]) !== Math.abs(offs[from]));
  const go = (i: number) => {
    if (i === cur) return;
    const d = offs[i] > 0 ? 1 : -1;
    setDir(d);
    setFrom(cur);
    setCur(i);
    onPick?.(cats[i], d);
  };
  const dx = drag ?? 0;
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    // полотно лабораторії масштабоване: переводимо рух пальця в пікселі стрічки
    const el = e.currentTarget;
    grab.current = { x0: e.clientX, base: 0, id: e.pointerId, moved: false, scale: el.getBoundingClientRect().width / el.offsetWidth || 1 };
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const d = (e.clientX - g.x0) / g.scale + g.base;
    if (!g.moved) {
      if (Math.abs(d) < 6) return;
      g.moved = true;
      // палець може вже відпустити екран — тоді захоплювати нічого
      if (e.currentTarget.hasPointerCapture?.(e.pointerId) === false) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* немає активного вказівника */
        }
      }
    }
    // Хто зараз найближче до середини — той і вибраний; стрічку перераховуємо від нього, щоб тягнути без кінця
    let best = 0;
    for (let k = -3; k <= 3; k++) if (Math.abs(pos(k) + d) < Math.abs(pos(best) + d)) best = k;
    if (best !== 0) {
      const i = (cur + best + n) % n;
      const shift = pos(best);
      // нова середня категорія зараз стоїть на pos(best) + d — там і лишається, лише стає точкою відліку
      g.base += shift;
      setDrag(d + shift);
      go(i);
    } else setDrag(d);
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    grab.current = null;
    if (!g || !g.moved) return;
    e.preventDefault();
    setDrag(null);
  };
  const R = 1000;
  return (
    <>
      <div
        data-no-pan
        className="relative h-[46px] cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing"
        style={mode === 'blur' ? { maskImage: 'linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent)' } : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          // після перетягування клік не має перемикати ще раз
          if (drag !== null) e.stopPropagation();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go((cur + 1) % n);
          if (e.key === 'ArrowLeft') go((cur - 1 + n) % n);
        }}
      >
        <div ref={meas} aria-hidden className="invisible absolute top-0 left-0 flex whitespace-nowrap">
          {cats.map((c) => (
            <span key={c} style={{ fontSize: 14, fontWeight: 400 }}>
              {c}
            </span>
          ))}
          {cats.map((c) => (
            <span key={'s' + c} style={{ fontSize: 16, fontWeight: 800 }}>
              {c}
            </span>
          ))}
        </div>
        {/* Позначка середини — маленька риска акценту під вибраною */}
        <span aria-hidden className="absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 bg-[var(--acc,#111)]" />
        {cats.map((c, i) => {
          const k = offs[i];
          const on = k === 0;
          const x = pos(k) + dx;
          const t = Math.max(-1, Math.min(1, x / R));
          // вгору: краї піднімаються; нахил — половина дотичної, щоб не крутило
          const y = mode === 'arc' ? -(R - Math.sqrt(R * R - (t * R) ** 2)) : 0;
          const rot = mode === 'arc' ? -((Math.asin(t) * 180) / Math.PI) * 0.5 : 0;
          const far = Math.min(1, Math.abs(x) / 190);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => go(i)}
              className="om-loop absolute top-[18px] left-1/2 leading-none whitespace-nowrap"
              style={{
                transform: `translate(calc(${x}px - 50%), ${y}px) rotate(${rot}deg)`,
                transformOrigin: '50% 50%',
                fontWeight: on ? 800 : 400,
                fontSize: on ? 16 : 14,
                color: on ? 'var(--acc-text,#111)' : '#555',
                opacity: mode === 'arc' ? 1 - far * 0.55 : 1,
                // E3 — помірне розмиття країв, E2 — ледь помітне
                filter: on ? 'none' : `blur(${(far * (mode === 'blur' ? 1.2 : 0.5)).toFixed(2)}px)`,
                transition: drag !== null ? 'font-weight .2s, font-size .2s, color .2s' : jumped[i] ? 'none' : undefined,
                visibility: w ? 'visible' : 'hidden',
              }}
            >
              {c}
            </button>
          );
        })}
      </div>
      {grid && <SwitchGrid cat={cats[cur]} dir={dir} />}
    </>
  );
}

const Section = ({ title, sub, children }: { title: string; sub: string; children: ReactNode }) => (
  <section className="space-y-4">
    <div>
      <div data-accent className="text-[26px]">
        {title}
      </div>
      <div className="text-[13px] text-[#767676]">{sub}</div>
    </div>
    <div className="flex gap-10">{children}</div>
  </section>
);

export function MenusBoard() {
  const vars = customVars(useAccent());
  return (
    <div className={`${medeoSans.variable} om-menus w-[1760px] space-y-14 bg-[#f7f7f5] p-8 font-sans text-[#111]`} style={vars}>
      <style>{MENUS_CSS}</style>
      <Section title="Список вибору — країна й валюта" sub="Тисніть «UA» або «₴» у шапці. Значення на кнопці котиться вгору, як цифри ціни; стрілка обертається.">
        <Phone name="A · Шторка" how="Розгортається з-під кнопки згори вниз (0,24 с), рядки доїжджають по черзі; кнопка й панель — одна рамка в колір акценту.">
          <Header kind="curtain" />
          <SearchBox />
          <StaticChips />
          <Grid items={GOODS['Усе']} />
        </Phone>
        <Phone name="B · Аркуш знизу" how="Виїжджає знизу (0,34 с) над притемненням — великі рядки під палець; закривається тапом по тіні або хрестиком.">
          <Header kind="sheet" />
          <SearchBox />
          <StaticChips />
          <Grid items={GOODS['Усе']} />
        </Phone>
        <Phone chosen name="C · Виростає з кнопки" how="Росте з кута кнопки з легким перельотом (0,3 с) і тінню; рядки проявляються слідом.">
          <Header kind="grow" />
          <SearchBox />
          <StaticChips />
          <Grid items={GOODS['Усе']} />
        </Phone>
      </Section>

      <Section title="Пошук — підказки" sub="Клацніть у поле й друкуйте: «кола», «мол», «ка». Порожнє поле — нещодавні запити; ↑↓ — вибір, Esc — закрити.">
        <SearchAttached />
        <SearchFull />
      </Section>

      <Section title="Перемикання категорій — коло 3" sub="Тисніть категорії; E2 і E3 можна тягнути вбік. D — тісніша рамка; E — стрічка по колу без кінця, вибрана завжди посередині.">
        <Phone name="D2 · Видошукач, тісний" how="Рамка обіймає сам текст, кути вдвічі менші (6 px); стрибок і блимання ті самі.">
          <Header />
          <SearchBox />
          <Categories kind="finder2" />
        </Phone>
        <Phone name="E2 · Насиченість, дуга" how="Стрічка без кінця, вибрана посередині. Вигинається вгору полого: краї трохи піднімаються, ледь нахиляються, блякнуть і ледь розмиваються. Можна тягнути пальцем.">
          <Header />
          <SearchBox />
          <LoopCats mode="arc" />
        </Phone>
        <Phone chosen name="E3 · Насиченість, розмиття" how="Та сама нескінченна стрічка, але рівна: що далі від середини, то сильніше розмита (до 1,2 px). Можна тягнути пальцем.">
          <Header />
          <SearchBox />
          <LoopCats mode="blur" />
        </Phone>
      </Section>

      <Section title="Перемикання категорій — коло 2" sub="Тисніть категорії. Сітка товарів так само їде в бік перемикання, лічильник котиться; змінюється лише сама стрічка.">
        <Phone name="D · Видошукач" how="Без заливки: чотири кути, як у рамки сканера, перестрибують на нову категорію з перельотом і коротко блимають.">
          <Header />
          <SearchBox />
          <Categories kind="finder" />
        </Phone>
        <Phone name="E · Насиченість" how="Тільки шрифт: вибрана плавно наливається від 400 до 800 і трохи більшає, решта тоншає й сіріє; сусіди розсуваються.">
          <Header />
          <SearchBox />
          <Categories kind="weight" />
        </Phone>
        <Phone name="F · Розкриття" how="Вибрана розсувається й показує, скільки в ній товарів; попередня згортається назад. Рамка чорна, без заливки.">
          <Header />
          <SearchBox />
          <Categories kind="reveal" />
        </Phone>
        <Phone name="G · Табло" how="Пластинка перевертається, як на вокзальному табло (0,5 с), і показує зворот у колір акценту; попередня перевертається назад.">
          <Header />
          <SearchBox />
          <Categories kind="flip" />
        </Phone>
      </Section>

      <Section title="Перемикання категорій — не підійшло" sub="Жоден не сподобався (09.12). Сітка товарів їде в бік перемикання: вправо — нова заходить справа, картки по черзі; лічильник котиться.">
        <Phone name="A · Ковзна плашка" how="Одна плашка акценту перетікає між категоріями й змінює ширину з легким перельотом (0,32 с); текст біліє слідом.">
          <Header />
          <SearchBox />
          <Categories kind="slide" />
        </Phone>
        <Phone name="B · Гусениця" how="Тонка лінія знизу: спершу тягнеться передній край, потім підтягується задній — видно напрямок руху.">
          <Header />
          <SearchBox />
          <Categories kind="ink" />
        </Phone>
        <Phone name="C · Заливка з дотику" how="Колір розливається колом із точки, куди натиснули (0,38 с); попередня категорія стікає до центру.">
          <Header />
          <SearchBox />
          <Categories kind="fill" />
        </Phone>
      </Section>
    </div>
  );
}
