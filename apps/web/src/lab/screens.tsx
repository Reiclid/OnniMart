'use client';

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { LabProduct } from './card';
import type { IconName } from './icons';
import { Btn, Card, fmt, G, Head, Img, Stage7, Track } from './wireframe';
import { LoopCats, MENUS_CSS } from './menus';
import { CkStamp, CONTROLS_CSS, SwSquash } from './controls';

/**
 * Решта сторінок вітрини на телефоні — з Фігми (сторінка Screens, секції Catalog, Product, Scan, Alerts,
 * Profile & settings, Auth, Onboarding), перенесені в стиль етапу 7: Medeo, акцент із кола, сірі плашки
 * замість фото, прямі кути. Мережі в прикладах — лише активні: Сільпо, NOVUS, METRO.
 */

const CHAINS = ['Сільпо', 'NOVUS', 'METRO'];
const LINE = 'border-[#e5e5e5]';
const at = (list: LabProduct[], i: number) => list[i % list.length];
const uah = (v: number) => fmt(v, 'UAH');
/** Зразки можуть мати будь-яку мережу; у макетах — лише активні */
export const active = (list: LabProduct[]) => list.map((p, i) => ({ ...p, chain: CHAINS[i % CHAINS.length], chains: Math.min(p.chains, CHAINS.length) }));

/* ——— Дрібні елементи ——— */

/** Перемикач — квадратний, без таблетки: повзунок їде, заливка — акцентом */
/**
 * Елементи вибору, обрані власником 10.12: перемикач S3 «гумовий», галочка C2 «штамп», круглий вибір R3 «крапля»
 * (кадри «Свої перемикачі»).
 */
function Switch({ on: start = false, label, value, onChange }: { on?: boolean; label: string; value?: boolean; onChange?: (v: boolean) => void }) {
  const [own, setOwn] = useState(start);
  const on = value ?? own;
  return <SwSquash on={on} set={(v) => (onChange ? onChange(v) : setOwn(v))} label={label} />;
}

function Radio({ on }: { on: boolean }) {
  return <span className={`h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] transition-colors duration-300 ${on ? 'border-[var(--acc,#000)]' : 'border-[#9a9a9a]'}`} />;
}

function Tick({ on }: { on: boolean }) {
  return <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center text-[var(--acc-text,#111)] transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`}>{<G name="check" size={18} />}</span>;
}

/** Один вибір зі списку: рядки з радіо (крапля R3 перетікає між колами) або галочкою справа */
function Pick({ items, start = 0, mark = 'radio' }: { items: { label: string; sub?: string; value?: string }[]; start?: number; mark?: 'radio' | 'tick' }) {
  const [{ v, prev }, setV] = useState({ v: start, prev: start });
  const set = (i: number) => setV((x) => ({ v: i, prev: x.v }));
  const H = items.some((it) => it.sub) ? 60 : 48;
  const down = v >= prev;
  const top = v * H + H / 2 - 5;
  return (
    <Box>
      <div className="relative">
        {mark === 'radio' && v >= 0 && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-4 z-[1] w-2.5 rounded-full bg-[var(--acc,#000)]"
            style={{
              top,
              bottom: items.length * H - top - 10,
              // Униз — спершу тягнеться нижній край, верхній наздоганяє; угору — навпаки
              transition: `top .28s cubic-bezier(.4,0,.2,1) ${down ? '.12s' : '0s'}, bottom .28s cubic-bezier(.4,0,.2,1) ${down ? '0s' : '.12s'}`,
            }}
          />
        )}
        {items.map((it, i) => (
          <button
            key={it.label}
            type="button"
            role={mark === 'radio' ? 'radio' : undefined}
            aria-checked={mark === 'radio' ? i === v : undefined}
            data-no-pan
            onClick={() => set(i)}
            style={{ height: H }}
            className={`flex w-full items-center gap-3 px-3 text-left text-[14px] transition-colors ${i ? `border-t ${LINE}` : ''} ${i === v ? 'bg-[var(--acc-tint,#f5f5f5)]' : ''}`}
          >
            {mark === 'radio' && <Radio on={i === v} />}
            <span className="flex-1">
              <span className={i === v ? 'font-semibold' : ''}>{it.label}</span>
              {it.sub && <span className="block text-[12px] text-[#8a8a8a]">{it.sub}</span>}
            </span>
            {it.value && <span className="text-[13px] text-[#767676] tabular-nums">{it.value}</span>}
            {mark === 'tick' && <Tick on={i === v} />}
          </button>
        ))}
      </div>
    </Box>
  );
}

/** Кілька виборів: рядки з галочкою-штампом C2 */
function Checks({ items, start }: { items: string[]; start: number[] }) {
  const [on, set] = useState(new Set(start));
  const flip = (i: number) => set((s) => (s.has(i) ? new Set([...s].filter((x) => x !== i)) : new Set([...s, i])));
  return (
    <Box>
      {items.map((t, i) => (
        <div key={t} className={`flex w-full items-center gap-3 px-3 py-3 text-left text-[14px] ${i ? `border-t ${LINE}` : ''}`}>
          <CkStamp on={on.has(i)} set={() => flip(i)} label={t} />
          <span data-no-pan className="flex-1 cursor-pointer" onClick={() => flip(i)}>
            {t}
          </span>
        </div>
      ))}
    </Box>
  );
}

function Box({ children }: { children: ReactNode }) {
  return <div className="border border-[#cfcfcf] bg-white">{children}</div>;
}

/** Група налаштувань: підпис капітеллю, рамка з рядками, пояснення під нею */
function Group({ label, children, foot }: { label?: string; children: ReactNode; foot?: string }) {
  return (
    <div className="space-y-1.5">
      {label && <div className="px-1 text-[11px] font-semibold tracking-[0.06em] text-[#767676] uppercase">{label}</div>}
      {children}
      {foot && <div className="px-1 text-[12px] leading-snug text-[#8a8a8a]">{foot}</div>}
    </div>
  );
}

/** Рядок: назва, значення сіре праворуч, шеврон — або свій елемент праворуч */
function Row({ label, value, end, danger, accent, first, icon }: { label: string; value?: string; end?: ReactNode; danger?: boolean; accent?: boolean; first?: boolean; icon?: IconName }) {
  return (
    <div data-press data-no-pan className={`flex min-h-12 items-center gap-3 px-3 py-2.5 text-[14px] ${first ? '' : `border-t ${LINE}`}`}>
      {icon && <G name={icon} size={20} className="text-[#555]" />}
      <span className={`flex-1 ${danger ? 'font-semibold text-[#d22]' : accent ? 'font-semibold text-[var(--acc-text,#111)]' : ''}`}>{label}</span>
      {value && <span className="max-w-[45%] truncate text-[13px] text-[#767676] tabular-nums">{value}</span>}
      {end ?? (!danger && !accent && <G name="next" size={16} className="text-[#9a9a9a]" />)}
    </div>
  );
}

/** Шапка вкладеної сторінки: назад, заголовок, дія праворуч */
function Top({ title, action, back = true, center }: { title?: string; action?: string; back?: boolean; center?: boolean }) {
  return (
    <div className="flex items-center gap-3 pb-1">
      {back && (
        <span data-press data-no-pan className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#cfcfcf]">
          <G name="back" size={20} />
        </span>
      )}
      {title && <h1 className={`flex-1 text-[22px] leading-tight ${center ? 'text-center' : ''}`}>{title}</h1>}
      {!title && <span className="flex-1" />}
      {action && <span className="text-[13px] font-semibold text-[var(--acc-text,#111)]">{action}</span>}
    </div>
  );
}

/** Поле вводу; помилка — червона рамка й підпис */
function Field({ label, value, secret, error, caret }: { label: string; value?: string; secret?: boolean; error?: boolean; caret?: boolean }) {
  return (
    <div className={`flex h-12 items-center gap-2 border-[1.5px] bg-white px-3 text-[15px] ${error ? 'border-[#d22]' : caret ? 'border-[var(--acc,#000)]' : 'border-[#cfcfcf]'}`}>
      <span className={`flex-1 ${value ? 'text-[#111]' : 'text-[#8a8a8a]'} ${secret && value ? 'tracking-[0.2em]' : ''}`}>
        {caret && !value && <span className="omx-caret mr-px inline-block h-[18px] w-[1.5px] translate-y-[3px] bg-[var(--acc,#000)]" />}
        {value ? (secret ? '•'.repeat(value.length) : value) : label}
        {caret && value && <span className="omx-caret ml-px inline-block h-[18px] w-[1.5px] translate-y-[3px] bg-[var(--acc,#000)]" />}
      </span>
      {secret && <span className="text-[12px] font-semibold text-[#767676]">показати</span>}
    </div>
  );
}

function Or() {
  return (
    <div className="flex items-center gap-3 text-[12px] text-[#8a8a8a]">
      <span className="h-px flex-1 bg-[#e5e5e5]" />
      або
      <span className="h-px flex-1 bg-[#e5e5e5]" />
    </div>
  );
}

/** Кнопка входу через Google: нейтральна, з літерою замість логотипа */
function GoogleBtn() {
  return (
    <span data-press data-no-pan className="flex h-12 items-center justify-center gap-2.5 border-[1.5px] border-[#cfcfcf] text-[15px] font-semibold">
      <span className="flex h-5 w-5 items-center justify-center border border-[#9a9a9a] text-[12px] font-bold">G</span>
      Продовжити з Google
    </span>
  );
}

/** Нижня шторка поверх затемненої сторінки */
function Sheet({ children, under }: { children: ReactNode; under: ReactNode }) {
  return (
    <div className="relative h-full">
      {under}
      <div className="absolute inset-0 bg-[rgba(10,12,30,.38)]" />
      <div className="absolute inset-x-0 bottom-0 bg-white px-4 pt-2.5 pb-6 shadow-[0_-1px_0_#cfcfcf]">
        <div className="mx-auto mb-3 h-1 w-9 bg-[#cfcfcf]" />
        {children}
      </div>
    </div>
  );
}

/** Рядок товару в списку каталогу: фото, назва, найнижча ціна, за літр, де найдешевше */
function ProductRow({ p, i }: { p: LabProduct; i: number }) {
  const sale = p.oldPrice !== null && p.oldPrice > p.price;
  return (
    <div className={`flex gap-3 py-3 ${i ? `border-t ${LINE}` : ''}`}>
      <div className="relative">
        <Img className="h-[72px] w-[72px]" />
        {sale && <span className="absolute top-1 left-1 bg-[var(--acc,#000)] px-1 text-[11px] font-bold text-[var(--on-acc,#fff)] tabular-nums">−{Math.round((1 - p.price / p.oldPrice!) * 100)}%</span>}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="line-clamp-2 text-[14px] leading-snug">{p.name}</div>
        <div className="flex items-baseline gap-2">
          <span className="text-[16px] font-bold tabular-nums">{fmt(p.price, p.currency)}</span>
          {sale && <span className="text-[12px] text-[#8a8a8a] line-through tabular-nums">{fmt(p.oldPrice!, p.currency)}</span>}
        </div>
        <span className="inline-block bg-[var(--acc-tint,#f5f5f5)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--acc-text,#111)]">найдешевше в {CHAINS[i % 3]}</span>
      </div>
    </div>
  );
}

/** Таб-бар: чотири розділи; без `onPick` — статичний для макета */
const TABS: [string, IconName][] = [
  ['Головна', 'home'],
  ['Каталог', 'catalog'],
  ['Сповіщення', 'bell'],
  ['Профіль', 'user'],
];

export type TabFx = 'slide' | 'fade' | 'grow' | 'steps';

function TabBar({ active = 0, onPick, fx }: { active?: number; onPick?: (i: number) => void; fx?: TabFx }) {
  return (
    <div className="omx-tabbar relative grid grid-cols-4 border-t border-[#cfcfcf] bg-white" data-fx={fx} style={{ '--t': active } as CSSProperties}>
      {fx && <span aria-hidden className="omx-ind" />}
      {TABS.map(([t, g], i) => (
        <button
          key={t}
          type="button"
          data-press
          data-no-pan
          aria-current={i === active ? 'page' : undefined}
          onClick={() => onPick?.(i)}
          className={`relative z-[1] flex flex-col items-center gap-1 py-2 text-[11px] transition-colors duration-200 ${i === active ? 'omx-on font-semibold text-[var(--acc-text,#111)]' : 'text-[#8a8a8a]'}`}
        >
          <span className="omx-ic flex h-7 w-9 items-center justify-center">
            <G name={g} size={22} />
          </span>
          {t}
        </button>
      ))}
    </div>
  );
}

/* ——— Сторінки ——— */

type P = { products: LabProduct[] };

/** Головна, стисла: для переходів між вкладками (повна — у каркасах етапу 7) */
export function HomeRoot({ products }: P) {
  return (
    <div className="omx-stack flex flex-col gap-5 px-4 pt-4">
      <div className="flex items-center justify-between">
        <span data-accent className="text-[19px]">OnniMart</span>
        <span className="flex items-center gap-1.5 border border-[#cfcfcf] px-2 py-1 text-[12px]">
          <G name="flag" size={14} />
          UA · ₴
        </span>
      </div>
      <div className="flex gap-2">
        <div className="flex h-11 flex-1 items-center gap-2 border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">
          <G name="search" size={18} />
          Пошук товару або бренду
        </div>
        <span className="flex h-11 w-11 items-center justify-center bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]">
          <G name="scan" size={22} />
        </span>
      </div>
      <div className="flex items-center gap-2 bg-[var(--acc-tint,#f5f5f5)] px-3 py-2.5 text-[12px] text-[#555]">
        <G name="clock" size={16} />
        Ціни 3 мереж · оновлено сьогодні о 08:40
      </div>
      <div className="space-y-3">
        <h2 className="text-[19px]">Гарячі знижки</h2>
        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((i) => (
            <Card key={i} p={at(products, i)} discount />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Щільність каталогу: false — дві колонки карток (за замовчуванням), true — щільний список. Перемикач — у налаштуваннях */
const DenseCtx = createContext<[boolean, (v: boolean) => void]>([false, () => {}]);

const CAT_STRIP = ['Усе', 'Молочне', 'Напої', 'Солодощі', 'Хліб', 'Мʼясо', 'Фрукти й овочі', 'Побут'];

/**
 * Каталог. Категорія — двома способами, щоб порівняти:
 * strip — та сама нескінченна стрічка E3, що на головній (обрано 09.12), а у фільтрах лишаються мережа й «2+ мережі»;
 * sheet — категорія першим фільтром, відкриває шторку зі списком і кількістю товарів (як у Фігмі).
 */
export function CatalogRoot({ products, cats = 'strip', dense: force }: P & { cats?: 'strip' | 'sheet'; dense?: boolean }) {
  const [ctx] = useContext(DenseCtx);
  const dense = force ?? ctx;
  const [pick, setPick] = useState({ i: 1, dir: 1, n: 0 });
  const filters = cats === 'sheet' ? ['Молочне', 'Мережа', 'У 2+ мережах'] : ['Мережа', 'У 2+ мережах'];
  const list = Array.from({ length: dense ? 5 : 4 }, (_, i) => at(products, i + 2 + pick.i * 2));
  return (
    <div className="omx-stack om-menus flex flex-col gap-4 px-4 pt-4">
      {cats === 'strip' && <style>{MENUS_CSS}</style>}
      <h1 className="text-[26px] leading-none">Каталог</h1>
      <div className="flex h-11 items-center gap-2 border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">
        <G name="search" size={18} />
        <span className="flex-1">Пошук або штрихкод</span>
        <G name="scan" size={20} className="text-[#111]" />
      </div>
      {cats === 'strip' && (
        <div className="-mx-4">
          <LoopCats mode="blur" cats={CAT_STRIP} grid={false} initial={pick.i} onPick={(c, dir) => setPick((x) => ({ i: CAT_STRIP.indexOf(c), dir, n: x.n + 1 }))} />
        </div>
      )}
      <div className="-mx-4 flex gap-2 overflow-hidden px-4">
        {filters.map((f) => {
          const on = f !== 'Мережа';
          return (
            <span key={f} data-press data-no-pan className={`flex shrink-0 items-center gap-1 border px-2.5 py-1.5 text-[13px] ${on ? 'border-[var(--acc,#000)] bg-[var(--acc-tint,#f5f5f5)] font-semibold text-[var(--acc-text,#111)]' : 'border-[#cfcfcf]'}`}>
              {f === 'У 2+ мережах' && <G name="check" size={14} />}
              {f}
              {f !== 'У 2+ мережах' && <G name="down" size={14} />}
            </span>
          );
        })}
        <span className="shrink-0 px-1 py-1.5 text-[13px] text-[#767676]">Скинути</span>
      </div>
      <div className="flex items-baseline justify-between text-[12px] text-[#767676]">
        <span className="tabular-nums">236 товарів</span>
        <span className="flex items-center gap-1">
          <G name="sort" size={14} />
          спершу дешевші
        </span>
      </div>
      <div key={pick.n} className={pick.n ? 'om-card-in' : ''} data-dir={pick.dir} style={{ '--i': 0 } as CSSProperties}>
        {dense ? (
          list.map((p, i) => <ProductRow key={i} p={p} i={i} />)
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            {list.map((p, i) => (
              <Card key={i} p={p} discount />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const CATS: [string, number][] = [
  ['Усі категорії', 1284],
  ['Напої', 412],
  ['Молочне', 236],
  ['Солодощі', 198],
  ['Хліб', 121],
  ['Мʼясо й риба', 96],
  ['Фрукти й овочі', 88],
];

function CatalogSheet({ products }: P) {
  return (
    <Sheet under={<CatalogRoot products={products} cats="sheet" />}>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-[19px]">Категорії</h2>
        <span className="text-[13px] font-semibold text-[var(--acc-text,#111)]">Закрити</span>
      </div>
      <Pick mark="tick" start={2} items={CATS.map(([label, n]) => ({ label, value: n.toLocaleString('uk-UA') }))} />
    </Sheet>
  );
}

/** Пошук під час введення: запити, категорія, три товари, «усі результати» */
function SearchTyping({ products }: P) {
  const q = 'мол';
  const bold = (t: string) => (
    <>
      <b className="font-semibold">{q}</b>
      {t.slice(q.length)}
    </>
  );
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <div className="flex gap-2">
        <div className="flex h-11 flex-1 items-center gap-2 border-[1.5px] border-[var(--acc,#000)] px-3 text-[15px]">
          <G name="search" size={18} />
          <span className="flex-1">
            {q}
            <span className="omx-caret ml-px inline-block h-[18px] w-[1.5px] translate-y-[3px] bg-[var(--acc,#000)]" />
          </span>
          <G name="close" size={18} className="text-[#767676]" />
        </div>
        <span className="flex items-center text-[14px] font-semibold text-[var(--acc-text,#111)]">Скасувати</span>
      </div>
      <Box>
        {['молоко', 'молоко шоколадне', 'молочний коктейль'].map((t, i) => (
          <div key={t} className={`flex items-center gap-3 px-3 py-2.5 text-[14px] ${i ? `border-t ${LINE}` : ''}`}>
            <G name="search" size={16} className="text-[#8a8a8a]" />
            <span className="flex-1">{bold(t)}</span>
            <G name="external" size={14} className="text-[#9a9a9a]" />
          </div>
        ))}
        <div className={`flex items-center gap-3 border-t ${LINE} px-3 py-2.5 text-[14px]`}>
          <G name="catalog" size={16} className="text-[#8a8a8a]" />
          <span className="flex-1">
            <b className="font-semibold">молоко</b> у <span className="text-[var(--acc-text,#111)]">Молочне</span>
          </span>
        </div>
      </Box>
      <Group label="Товари">
        <Box>
          {[0, 1, 2].map((i) => {
            const p = at(products, i + 4);
            return (
              <div key={i} className={`flex items-center gap-3 px-3 py-2.5 ${i ? `border-t ${LINE}` : ''}`}>
                <Img className="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px]">{p.name}</div>
                  <div className="text-[12px] text-[#767676] tabular-nums">
                    від {fmt(p.price, p.currency)} · {Math.max(2, p.chains)} мережі
                  </div>
                </div>
              </div>
            );
          })}
        </Box>
      </Group>
      <span className="text-[14px] font-semibold text-[var(--acc-text,#111)]">Усі результати для «{q}» →</span>
    </div>
  );
}

/** Сканер: камера, рамка з кутами, лінія, що бігає; знайдений товар — у шторці */
function Scanner({ products }: P) {
  const p = at(products, 3);
  return (
    <div className="relative h-full bg-[#14161c] text-white">
      <div className="flex items-center justify-between px-4 pt-4">
        <span className="flex h-9 w-9 items-center justify-center border border-white/40">
          <G name="close" size={20} />
        </span>
        <span className="text-[15px] font-semibold">Сканувати штрихкод</span>
        <span className="w-9" />
      </div>
      <div className="relative mx-auto mt-16 h-[200px] w-[260px]">
        {[
          'top-0 left-0 border-t-[3px] border-l-[3px]',
          'top-0 right-0 border-t-[3px] border-r-[3px]',
          'bottom-0 left-0 border-b-[3px] border-l-[3px]',
          'right-0 bottom-0 border-r-[3px] border-b-[3px]',
        ].map((c) => (
          <span key={c} className={`absolute h-8 w-8 border-[var(--acc,#fff)] ${c}`} />
        ))}
        <div className="absolute inset-x-10 top-12 bottom-12 flex items-stretch justify-center gap-[3px] opacity-70">
          {[3, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 2, 1].map((w, i) => (
            <span key={i} className="bg-white" style={{ width: w }} />
          ))}
        </div>
        <span className="omx-scanline absolute inset-x-4 h-0.5 bg-[var(--acc,#fff)] shadow-[0_0_12px_var(--acc,#fff)]" />
      </div>
      <div className="mt-6 text-center text-[13px] text-white/70">Наведіть камеру на штрихкод</div>
      <div className="absolute inset-x-0 bottom-0 space-y-3 bg-white px-4 pt-2.5 pb-5 text-[#111]">
        <div className="mx-auto h-1 w-9 bg-[#cfcfcf]" />
        <div className="flex items-center gap-3">
          <Img className="h-14 w-14" />
          <div className="line-clamp-2 flex-1 text-[15px] font-semibold">{p.name}</div>
        </div>
        <div className="flex items-center justify-between bg-[var(--acc-tint,#f5f5f5)] px-3 py-2.5">
          <div>
            <div className="text-[13px] font-semibold text-[var(--acc-text,#111)]">Найдешевше в NOVUS</div>
            <div className="text-[12px] text-[#555] tabular-nums">на {uah(4.3)} менше, ніж деінде</div>
          </div>
          <span className="text-[22px] font-bold tabular-nums">{fmt(p.price, p.currency)}</span>
        </div>
        <Btn primary wide>
          Відкрити товар
        </Btn>
        <Btn wide>
          <G name="bell" size={18} />
          <span className="ml-2">Стежити за ціною</span>
        </Btn>
      </div>
    </div>
  );
}

/** Стежити за ціною: шторка поверх товару — будь-яка знижка або поріг на барабанах */
function TrackSheet({ products }: P) {
  const p = products[0];
  return (
    <Sheet
      under={
        <div>
          <Img className="aspect-square w-full" label="фото товару" />
          <div className="space-y-2 px-4 pt-4">
            <h1 className="text-[22px] leading-tight">{p.name}</h1>
            <div className="text-[28px] font-bold tabular-nums">{fmt(p.price, p.currency)}</div>
          </div>
        </div>
      }
    >
      <div className="-mx-4 [&>div]:border-0">
        <Track p={p} k={1} />
      </div>
    </Sheet>
  );
}

/** Сповіщення: ціни, що впали (нові — з квадратиком), і за чим стежу — з перемикачами */
export function AlertsRoot({ products }: P) {
  return (
    <div className="omx-stack flex flex-col gap-4 px-4 pt-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-[26px] leading-none">Сповіщення</h1>
        <span className="text-[13px] font-semibold text-[var(--acc-text,#111)]">Прочитати всі</span>
      </div>
      <Group label="Ціна впала · 2 нові">
        <Box>
          {[0, 1, 2].map((i) => {
            const p = at(products, i);
            const old = p.oldPrice && p.oldPrice > p.price ? p.oldPrice : p.price * 1.2;
            return (
              <div key={i} className={`flex gap-3 px-3 py-3 ${i ? `border-t ${LINE}` : ''}`}>
                <Img className="h-12 w-12" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{p.name}</div>
                  <div className="flex items-baseline gap-2 text-[13px] tabular-nums">
                    <b>{fmt(p.price, p.currency)}</b>
                    <span className="text-[#8a8a8a] line-through">{fmt(old, p.currency)}</span>
                    <span className="font-semibold text-[var(--acc-text,#111)]">−{Math.round((1 - p.price / old) * 100)}%</span>
                  </div>
                  <div className="text-[12px] text-[#8a8a8a]">
                    {CHAINS[i]} · {['12 хв тому', '2 год тому', 'учора'][i]}
                  </div>
                </div>
                {i < 2 && <span className="mt-1 h-2 w-2 shrink-0 bg-[var(--acc,#000)]" />}
              </div>
            );
          })}
        </Box>
      </Group>
      <Group label="Стежу · 3">
        <Box>
          {[3, 4, 5].map((n, i) => {
            const p = at(products, n);
            const target = Math.floor(p.price * 0.9);
            const left = (p.price - target) / p.price;
            return (
              <div key={n} className={`flex gap-3 px-3 py-3 ${i ? `border-t ${LINE}` : ''}`}>
                <Img className="h-12 w-12" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate text-[14px] font-semibold">{p.name}</div>
                  <div className="text-[12px] text-[#555] tabular-nums">{i === 1 ? 'Будь-яка знижка' : `Ціль ≤ ${fmt(target, p.currency)}`}</div>
                  {i !== 1 && (
                    <div className="h-1 bg-[#e5e5e5]">
                      <div className="h-full bg-[var(--acc,#000)]" style={{ width: `${Math.round((1 - left * 4) * 100)}%` }} />
                    </div>
                  )}
                </div>
                <Switch on={i < 2} label="Стежити" />
              </div>
            );
          })}
        </Box>
      </Group>
    </div>
  );
}

/** Профіль: акаунт, моє, налаштування, допомога, вихід */
export function ProfileRoot() {
  return (
    <div className="omx-stack flex flex-col gap-4 px-4 pt-4">
      <h1 className="text-[26px] leading-none">Профіль</h1>
      <Box>
        <div data-press data-no-pan className="flex items-center gap-3 px-3 py-3">
          <span className="flex h-11 w-11 items-center justify-center bg-[var(--acc,#000)] text-[18px] font-bold text-[var(--on-acc,#fff)]">О</span>
          <div className="flex-1">
            <div className="text-[15px] font-semibold">Олена К.</div>
            <div className="text-[12px] text-[#767676]">olena@example.com</div>
          </div>
          <G name="next" size={16} className="text-[#9a9a9a]" />
        </div>
      </Box>
      <Group label="Моє">
        <Box>
          <Row first icon="bell" label="Стежу за цінами" value="3 активні" />
          <Row icon="check" label="Список покупок" value="7 товарів" />
          <Row icon="clock" label="Переглянуте" value="12" />
          <Row icon="store" label="Улюблені мережі" value="Сільпо, NOVUS" />
        </Box>
      </Group>
      <Group label="Налаштування">
        <Box>
          <Row first icon="flag" label="Країна й валюта" value="Україна · ₴" />
          <Row icon="sliders" label="Налаштування" />
        </Box>
      </Group>
      <Group label="Допомога">
        <Box>
          <Row first icon="info" label="Допомога й відгук" />
          <Row icon="external" label="Про OnniMart" value="v0.1" />
        </Box>
      </Group>
      <Box>
        <Row first icon="logout" label="Вийти" danger />
      </Box>
    </div>
  );
}

function DenseSwitch() {
  const [dense, setDense] = useContext(DenseCtx);
  return <Switch label="Щільний каталог" value={dense} onChange={setDense} />;
}

function Settings() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Налаштування" />
      <Group label="Сповіщення">
        <Box>
          <Row first label="Пуш-сповіщення" end={<Switch on label="Пуш-сповіщення" />} />
          <Row label="Ел. пошта" end={<Switch label="Ел. пошта" />} />
          <Row label="Знижки від" value="10 %" />
        </Box>
      </Group>
      <Group label="Покупки">
        <Box>
          <Row first label="Країна" value="Україна" />
          <Row label="Улюблені мережі" value="Сільпо, NOVUS, METRO" />
          <Row label="Ціна за л / кг" end={<Switch on label="Ціна за л / кг" />} />
        </Box>
      </Group>
      <Group label="Вигляд" foot="Щільний каталог — список рядків: більше товарів на екрані, фото менші.">
        <Box>
          <Row first label="Щільний каталог" end={<DenseSwitch />} />
          <Row label="Розмір тексту" value="Звичайний" />
          <Row label="Тема" value="Як у системі" />
          <Row label="Мова" value="Українська" />
        </Box>
      </Group>
      <Group label="Акаунт">
        <Box>
          <Row first label="Приватність і дані" />
          <Row label="Видалити акаунт" danger />
        </Box>
      </Group>
    </div>
  );
}

function Recent({ products }: P) {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Переглянуте" action="Очистити" />
      <p className="text-[12px] leading-snug text-[#8a8a8a]">Спершу нові, до 50 товарів. Гостю — лише на цьому пристрої; після входу список переходить в акаунт.</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-5">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} p={at(products, i + 5)} discount />
        ))}
      </div>
    </div>
  );
}

function Privacy() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Приватність і дані" />
      <Group label="Рекомендації" foot="Беремо товари, які ви переглядаєте, відстежуєте й шукаєте, щоб упорядкувати головну й пошук. Без реклами й сторонніх трекерів.">
        <Box>
          <Row first label="Особисті рекомендації" end={<Switch on label="Особисті рекомендації" />} />
        </Box>
      </Group>
      <Group label="Історія переглядів" foot="Зберігаємо 180 днів і видаляємо разом з акаунтом. Вимкнені рекомендації стирають усе, що зібрано.">
        <Box>
          <Row first label="Переглянуте" value="12 товарів" />
          <Row label="Очистити історію" danger />
        </Box>
      </Group>
    </div>
  );
}

function CountryCurrency() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Країна й валюта" />
      <Group label="Країна" foot="Каталог, пошук і знижки показують мережі цієї країни.">
        <Pick
          items={[
            { label: 'Україна', sub: 'Сільпо, NOVUS, METRO' },
            { label: 'Німеччина', sub: 'незабаром' },
          ]}
        />
      </Group>
      <Group label="Валюта" foot="«Автоматично» — за країною. Мережі тримають свої ціни; перерахунок — поруч, за курсом НБУ / ЄЦБ на сьогодні.">
        <Box>
          <Row first label="Ціни в" value="Автоматично · ₴" />
        </Box>
      </Group>
      <Group label="Приклад">
        <Box>
          <div className="flex items-center gap-3 px-3 py-3">
            <span className="flex h-9 w-9 items-center justify-center bg-[var(--acc-tint,#f5f5f5)] text-[13px] font-bold text-[var(--acc-text,#111)]">M</span>
            <div className="flex-1">
              <div className="text-[14px] font-semibold">METRO · Молоко 2,5 %</div>
              <div className="text-[12px] text-[#767676] tabular-nums">у магазині: 1,19 €</div>
            </div>
            <span className="text-[15px] font-bold tabular-nums">≈ {uah(57.9)}</span>
          </div>
        </Box>
      </Group>
    </div>
  );
}

function PreferredChains() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Улюблені мережі" />
      <Group label="Україна" foot="Нові сповіщення стежать лише за цими мережами. Нічого не обрано — за всіма.">
        <Checks items={CHAINS} start={[0, 1]} />
      </Group>
      <Group label="Німеччина" foot="Мережі Німеччини зʼявляться, коли їх підключимо.">
        <Box>
          <Row first label="METRO" value="незабаром" end={<span />} />
        </Box>
      </Group>
    </div>
  );
}

function DiscountsFrom() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Знижки від" />
      <Group label="Сповіщення про ціни" foot="Менші знижки не надсилаємо. Ціна нижче вашої цілі — сповіщаємо завжди.">
        <Pick mark="tick" start={1} items={['Будь-яка знижка', '10 %', '20 %', '30 %', '50 %'].map((label) => ({ label }))} />
      </Group>
    </div>
  );
}

function Currency() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Валюта" />
      <Group label="Показувати ціни в">
        <Pick mark="tick" items={[{ label: 'Автоматично', value: 'за країною · ₴' }]} />
      </Group>
      <Group label="Популярні" foot="Курси: ЄЦБ і НБУ для гривні. Оновлюємо щодня.">
        <Pick mark="tick" start={-1} items={['Гривня · ₴', 'Євро · €', 'Долар США · $', 'Фунт · £', 'Злотий · zł'].map((label) => ({ label }))} />
      </Group>
    </div>
  );
}

function DeleteAccount() {
  return (
    <Sheet under={<Settings />}>
      <div className="space-y-3">
        <h2 className="text-[19px]">Видалити акаунт?</h2>
        <p className="text-[13px] leading-snug text-[#555]">Сповіщення про ціни, список покупок і переглянуте зникнуть разом з акаунтом. Скасувати не вийде.</p>
        <span data-press data-no-pan className="flex h-11 items-center justify-center bg-[#d22] text-[14px] font-semibold text-white">
          Так, видалити акаунт
        </span>
        <Btn wide>Скасувати</Btn>
      </div>
    </Sheet>
  );
}

function NotifySettings() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      <Top title="Сповіщення" />
      <Group label="Цей телефон">
        <Box>
          <Row first label="Пуш-сповіщення" end={<Switch on label="Пуш-сповіщення" />} />
          <Row label="Надіслати тестове" accent />
        </Box>
      </Group>
      <Group label="Знижки">
        <Box>
          <Row first label="Сповіщати від" value="20 %" />
        </Box>
      </Group>
      <Group label="Інші пристрої">
        <Box>
          <Row first label="Ноутбук · Chrome" end={<span className="text-[13px] font-semibold text-[#d22]">Вимкнути</span>} />
        </Box>
      </Group>
    </div>
  );
}

/* ——— Вхід ——— */

function Auth({ title, fields, primary, link }: { title: string; fields: ReactNode; primary: string; link: string }) {
  return (
    <div className="flex h-full flex-col px-4 pt-4 pb-6">
      <Top />
      <h1 className="mt-16 mb-8 text-center text-[30px]">{title}</h1>
      <div className="space-y-3">
        <GoogleBtn />
        <Or />
        {fields}
      </div>
      <div className="mt-auto space-y-3 text-center">
        <Btn primary wide>
          {primary}
        </Btn>
        <span className="block text-[14px] font-semibold text-[var(--acc-text,#111)]">{link}</span>
      </div>
    </div>
  );
}

const SignIn = () => <Auth title="Вхід" primary="Увійти" link="Створити акаунт" fields={<><Field label="Ел. пошта" caret /><Field label="Пароль" secret /></>} />;
const SignUp = () => <Auth title="Новий акаунт" primary="Створити акаунт" link="У мене вже є акаунт" fields={<><Field label="Ел. пошта" /><Field label="Пароль" secret /><Field label="Повторіть пароль" secret /></>} />;
const SignInError = () => (
  <Auth
    title="Вхід"
    primary="Увійти"
    link="Створити акаунт"
    fields={
      <>
        <Field label="Ел. пошта" value="olena@example.com" />
        <Field label="Пароль" value="qwerty1234" secret error />
        <div className="flex items-center gap-1.5 text-[13px] text-[#d22]">
          <G name="alert" size={16} />
          Неправильна пошта або пароль
        </div>
      </>
    }
  />
);

/** Попросити дозвіл на сповіщення: два приклади сповіщень замість ілюстрації */
function AlertsOptIn({ products }: P) {
  return (
    <div className="flex h-full flex-col px-4 pt-4 pb-6">
      <span className="self-end text-[14px] font-semibold text-[var(--acc-text,#111)]">Пропустити</span>
      <div className="mt-24 space-y-2 bg-[var(--acc-tint,#f5f5f5)] p-3">
        {[0, 1].map((i) => {
          const p = at(products, i);
          return (
            <div key={i} className="omx-note flex gap-3 border border-[#cfcfcf] bg-white px-3 py-2.5" style={{ '--i': i } as CSSProperties}>
              <span data-accent className="flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--acc,#000)] text-[15px] text-[var(--on-acc,#fff)]">
                O
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-[14px] font-semibold">
                  <span className="truncate">{p.name}</span>
                  <span className="shrink-0 text-[11px] font-normal text-[#8a8a8a]">{i ? '2 год' : 'зараз'}</span>
                </div>
                <div className="text-[12px] text-[#555] tabular-nums">
                  {fmt(p.price, p.currency)} у {CHAINS[i]} · −{12 + i * 11}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <h1 className="mt-8 text-[30px] leading-[1.05]">
        Ціна впала?
        <br />
        Ми скажемо.
      </h1>
      <p className="mt-3 text-[14px] text-[#555]">Лише про те, за чим ви стежите. Без реклами.</p>
      <div className="mt-auto">
        <Btn primary wide>
          Увімкнути сповіщення
        </Btn>
      </div>
    </div>
  );
}

/* ——— Перший запуск ——— */

function Steps({ n }: { n: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1 transition-all ${i === n ? 'w-6 bg-[var(--acc,#000)]' : 'w-3 bg-[#cfcfcf]'}`} />
        ))}
      </span>
      <span className="text-[14px] font-semibold text-[var(--acc-text,#111)]">Пропустити</span>
    </div>
  );
}

function Welcome({ products }: P) {
  const p = products[0];
  return (
    <div className="flex h-full flex-col px-4 pt-4 pb-6">
      <Steps n={0} />
      <div className="mt-20 border border-[#cfcfcf]">
        <div className="flex items-center gap-3 border-b border-[#e5e5e5] px-3 py-2.5">
          <Img className="h-10 w-10" />
          <span className="line-clamp-1 flex-1 text-[14px] font-semibold">{p.name}</span>
        </div>
        {CHAINS.map((c, i) => (
          <div key={c} className={`flex items-center gap-3 px-3 py-2.5 text-[14px] ${i ? `border-t ${LINE}` : 'bg-[var(--acc-tint,#f5f5f5)]'}`}>
            <span className="flex-1 font-semibold">{c}</span>
            {!i && <span className="bg-[var(--acc,#000)] px-1.5 text-[11px] font-semibold text-[var(--on-acc,#fff)]">найдешевше</span>}
            <span className="w-24 text-right font-bold tabular-nums">{fmt(p.price * (1 + i * 0.06), p.currency)}</span>
          </div>
        ))}
      </div>
      <h1 className="mt-8 text-[30px] leading-[1.05]">
        Той самий товар —
        <br />
        найнижча ціна
      </h1>
      <p className="mt-3 text-[14px] text-[#555]">Порівнюємо ціни Сільпо, NOVUS і METRO щодня.</p>
      <div className="mt-auto">
        <Btn primary wide>
          Почати
        </Btn>
      </div>
    </div>
  );
}

function OnboardCountry() {
  return (
    <div className="flex h-full flex-col gap-5 px-4 pt-4 pb-6">
      <Steps n={1} />
      <h1 className="mt-6 text-[26px] leading-tight">Де ви купуєте?</h1>
      <Group label="Країна">
        <Pick
          items={[
            { label: 'Україна', sub: '3 мережі' },
            { label: 'Німеччина', sub: 'незабаром' },
          ]}
        />
      </Group>
      <Group label="Мова">
        <Pick mark="tick" items={[{ label: 'Українська' }, { label: 'English' }, { label: 'Deutsch' }]} />
      </Group>
      <div className="mt-auto">
        <Btn primary wide>
          Далі
        </Btn>
      </div>
    </div>
  );
}

const INTERESTS = ['Молочне', 'Напої', 'Солодощі', 'Хліб', 'Мʼясо', 'Фрукти й овочі', 'Побут', 'Для дітей'];

function Personalise() {
  const [on, set] = useState(new Set([0, 1, 4]));
  return (
    <div className="flex h-full flex-col gap-5 px-4 pt-4 pb-6">
      <Steps n={2} />
      <h1 className="mt-6 text-[26px] leading-tight">Що купуєте частіше?</h1>
      <p className="-mt-3 text-[14px] text-[#555]">Покажемо ці знижки першими. Змінити можна в профілі.</p>
      <div className="flex flex-wrap gap-2">
        {INTERESTS.map((t, i) => (
          <button
            key={t}
            type="button"
            data-no-pan
            onClick={() => set((s) => (s.has(i) ? new Set([...s].filter((x) => x !== i)) : new Set([...s, i])))}
            className={`flex items-center gap-1.5 border-[1.5px] px-3 py-2 text-[14px] transition-colors duration-150 ${on.has(i) ? 'border-[var(--acc,#000)] bg-[var(--acc,#000)] font-semibold text-[var(--on-acc,#fff)]' : 'border-[#cfcfcf]'}`}
          >
            {on.has(i) && <G name="check" size={14} />}
            {t}
          </button>
        ))}
      </div>
      <Group label="Улюблені мережі">
        <Checks items={CHAINS} start={[0, 1, 2]} />
      </Group>
      <div className="mt-auto">
        <Btn primary wide>
          Готово
        </Btn>
      </div>
    </div>
  );
}

/* ——— Дошка екранів ——— */

const SCREEN_CSS = `
@keyframes omx-caret{0%,49%{opacity:1}50%,100%{opacity:0}}
.omx-caret{animation:omx-caret 1.05s steps(1) infinite}
@keyframes omx-scan{0%,100%{top:12%}50%{top:84%}}
.omx-scanline{animation:omx-scan 2.2s cubic-bezier(.45,0,.55,1) infinite}
@keyframes omx-note{0%,8%{opacity:0;transform:translateY(-14px)}18%,88%{opacity:1;transform:none}100%{opacity:0;transform:none}}
.omx-note{animation:omx-note 5s cubic-bezier(.2,.8,.2,1) infinite;animation-delay:calc(var(--i)*.5s)}
@media (prefers-reduced-motion: reduce){.omx-caret,.omx-scanline,.omx-note{animation:none}}
`;

/** Телефон 390 px: заголовок і пояснення над ним, сторінка, таб-бар (якщо розділ має його) */
function Phone({ title, note, tab, h = 844, children }: { title: string; note?: string; tab?: number; h?: number; children: ReactNode }) {
  return (
    <div className="w-[390px] shrink-0 space-y-3">
      <div className="min-h-[64px] space-y-1">
        <div className="text-[15px] font-bold text-[#111]">{title}</div>
        {note && <div className="text-[12px] leading-snug text-[#666]">{note}</div>}
      </div>
      <div className="flex flex-col overflow-hidden bg-white font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" style={{ height: h }}>
        <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
        {tab !== undefined && <TabBar active={tab} />}
      </div>
    </div>
  );
}

function Lane({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div className="flex items-baseline gap-4 border-b border-[#cfcfcf] pb-2">
        <h2 className="text-[24px] text-[#111]">{title}</h2>
        <span className="text-[13px] text-[#767676]">{sub}</span>
      </div>
      <div className="flex gap-[60px]">{children}</div>
    </section>
  );
}

export function ScreensBoard({ products: all }: P) {
  const products = active(all);
  const dense = useState(false);
  return (
    <Stage7>
      <DenseCtx.Provider value={dense}>
      <style>{SCREEN_CSS}</style>
      <style>{TAB_CSS}</style>
      <style>{CONTROLS_CSS}</style>
      <div className="w-[4190px] space-y-16 bg-[#f4f4f4] p-10">
        <Lane title="Каталог і пошук" sub="Фігма: 02, Search, Catalog — filters row, category sheet">
          <Phone title="Каталог · А — стрічка категорій" note="Як на головній (E3, обрано 09.12): нескінченна стрічка, вибрана посередині — тягніть або тисніть, картки їдуть у бік перемикання. У фільтрах лишаються мережа й «У 2+ мережах». Дві колонки карток." tab={1}>
            <CatalogRoot products={products} />
          </Phone>
          <Phone title="Каталог · Б — категорія у фільтрах" note="Як у Фігмі: категорія — перший фільтр, відкриває шторку зі списком і кількістю товарів. Місця на екрані більше, але категорію видно лише в кнопці." tab={1}>
            <CatalogRoot products={products} cats="sheet" />
          </Phone>
          <Phone title="Каталог · щільний список" note="Коли в налаштуваннях увімкнено «Щільний каталог» (перемикач у «Налаштуваннях» нижче змінює й каталоги ліворуч)." tab={1}>
            <CatalogRoot products={products} dense />
          </Phone>
          <Phone title="Каталог · шторка категорій" note="Шторка знизу з кількістю товарів; галочка — вибрана. Тап по рядку — вибір." tab={1}>
            <CatalogSheet products={products} />
          </Phone>
          <Phone title="Пошук · введення" note="З другої літери: до трьох підказок запиту, категорія, три товари з ціною «від», унизу — усі результати. Відкривається на весь екран (обрано 09.12).">
            <SearchTyping products={products} />
          </Phone>
        </Lane>
        <Lane title="Товар і сканер" sub="Фігма: 04 Scanner, 09 Track price">
          <Phone title="Сканер" note="Кути рамки — акцентом, лінія бігає. Знайдений товар — у шторці: де найдешевше й на скільки, відкрити або стежити.">
            <Scanner products={products} />
          </Phone>
          <Phone title="Стежити за ціною" note="Шторка поверх товару: будь-яка знижка або поріг на барабанах (тягніть, крутіть колесом).">
            <TrackSheet products={products} />
          </Phone>
        </Lane>
        <Lane title="Сповіщення" sub="Фігма: 05 Alerts — redesign, 25 Turn on price alerts, 26 Notifications">
          <Phone title="Сповіщення" note="Згори — ціни, що впали (квадратик — нове). Нижче — за чим стежу: ціль і смужка, скільки лишилось; перемикач ставить на паузу." tab={2}>
            <AlertsRoot products={products} />
          </Phone>
          <Phone title="Увімкнути сповіщення" note="Після першого «Стежити»: два приклади сповіщень замість картинки, одна кнопка, «Пропустити».">
            <AlertsOptIn products={products} />
          </Phone>
          <Phone title="Налаштування сповіщень" note="Цей телефон, поріг знижки, інші пристрої." tab={3}>
            <NotifySettings />
          </Phone>
        </Lane>
        <Lane title="Профіль і налаштування" sub="Фігма: 07, 08, 11, 12, 17–21">
          <Phone title="Профіль" tab={3}>
            <ProfileRoot />
          </Phone>
          <Phone title="Налаштування" note="Новий рядок «Щільний каталог» — перемикає каталоги вгорі наживо. Перемикачі — S3 «гумовий» (обрано 10.12)." tab={3}>
            <Settings />
          </Phone>
          <Phone title="Переглянуте" tab={3}>
            <Recent products={products} />
          </Phone>
          <Phone title="Приватність і дані" tab={3}>
            <Privacy />
          </Phone>
          <Phone title="Країна й валюта" tab={3}>
            <CountryCurrency />
          </Phone>
          <Phone title="Улюблені мережі" note="Лише активні мережі; галочка — стежимо." tab={3}>
            <PreferredChains />
          </Phone>
          <Phone title="Знижки від" tab={3}>
            <DiscountsFrom />
          </Phone>
          <Phone title="Валюта" tab={3}>
            <Currency />
          </Phone>
          <Phone title="Видалити акаунт" note="Шторка з червоною кнопкою й «Скасувати» — повна ширина обох." tab={3}>
            <DeleteAccount />
          </Phone>
        </Lane>
        <Lane title="Вхід" sub="Фігма: 22–24">
          <Phone title="Вхід">
            <SignIn />
          </Phone>
          <Phone title="Новий акаунт">
            <SignUp />
          </Phone>
          <Phone title="Вхід · помилка" note="Червона рамка лише на паролі; пояснення під полями.">
            <SignInError />
          </Phone>
        </Lane>
        <Lane title="Перший запуск" sub="Фігма: 14–16">
          <Phone title="Вітання" note="Замість картинки — те, що робить сервіс: одна позиція в трьох мережах, найдешевша підсвічена.">
            <Welcome products={products} />
          </Phone>
          <Phone title="Країна й мова">
            <OnboardCountry />
          </Phone>
          <Phone title="Що купуєте частіше" note="Категорії — квадратні перемикачі, кілька одразу; мережі — галочки.">
            <Personalise />
          </Phone>
        </Lane>
      </div>
      </DenseCtx.Provider>
    </Stage7>
  );
}

/* ——— Переходи між вкладками ——— */

/**
 * Чотири варіанти, як таб-бар перемикає сторінки. Кожен має свій індикатор вкладки, у парі з рухом сторінки:
 * slide — сторінка їде в бік вкладки, лінія над таб-баром їде слідом;
 * fade — крізь білий: стара гасне, нова проявляється з легким збільшенням, квадрат під іконкою спалахує;
 * grow — нова сторінка виростає колом з натиснутої вкладки, як список C «виростає з кнопки»;
 * steps — блоки нової сторінки підіймаються сходинками, лінза ковзає між вкладками з пружиною.
 * Тривалість множиться на --slow, щоб роздивитись.
 */
const TAB_CSS = `
.omx-tx{--slow:1}
.omx-tx[data-slow]{--slow:4}
.omx-pg{position:absolute;inset:0;background:#fff;overflow:hidden}
.omx-in{z-index:2}.omx-out{z-index:1;pointer-events:none}

.omx-tx[data-fx=slide] .omx-in{animation:omx-slide-in calc(.34s*var(--slow)) cubic-bezier(.2,.8,.2,1) both}
.omx-tx[data-fx=slide] .omx-out{animation:omx-slide-out calc(.34s*var(--slow)) cubic-bezier(.2,.8,.2,1) both}
@keyframes omx-slide-in{from{transform:translateX(calc(var(--d)*100%))}to{transform:none}}
@keyframes omx-slide-out{to{transform:translateX(calc(var(--d)*-28%));filter:brightness(.9)}}

.omx-tx[data-fx=fade] .omx-out{animation:omx-fade-out calc(.09s*var(--slow)) linear both}
.omx-tx[data-fx=fade] .omx-in{animation:omx-fade-in calc(.22s*var(--slow)) cubic-bezier(.2,.8,.2,1) calc(.09s*var(--slow)) both}
@keyframes omx-fade-out{to{opacity:0;transform:scale(.985)}}
@keyframes omx-fade-in{from{opacity:0;transform:scale(.965)}to{opacity:1;transform:none}}

.omx-tx[data-fx=grow] .omx-in{animation:omx-grow calc(.46s*var(--slow)) cubic-bezier(.3,.7,.2,1) both}
.omx-tx[data-fx=grow] .omx-out{animation:omx-shrink calc(.46s*var(--slow)) cubic-bezier(.3,.7,.2,1) both}
@keyframes omx-grow{from{clip-path:circle(0 at var(--x) 104%)}to{clip-path:circle(150% at var(--x) 104%)}}
@keyframes omx-shrink{to{transform:scale(.96);filter:brightness(.85)}}

.omx-tx[data-fx=steps] .omx-out{animation:omx-fade-out calc(.12s*var(--slow)) linear both}
.omx-tx[data-fx=steps] .omx-in{animation:omx-hold calc(.5s*var(--slow)) both}
.omx-tx[data-fx=steps] .omx-in .omx-stack>*{animation:omx-step calc(.38s*var(--slow)) cubic-bezier(.2,.8,.2,1) both}
${Array.from({ length: 8 }, (_, i) => `.omx-tx[data-fx=steps] .omx-in .omx-stack>:nth-child(${i + 1}){animation-delay:calc(${0.06 + i * 0.045}s*var(--slow))}`).join('\n')}
@keyframes omx-step{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes omx-hold{to{opacity:1}}

.omx-ind{position:absolute;pointer-events:none}
.omx-tabbar[data-fx=slide] .omx-ind{top:-1.5px;left:0;width:25%;height:3px;background:var(--acc,#000);transform:translateX(calc(var(--t)*100%));transition:transform calc(.34s*var(--slow,1)) cubic-bezier(.2,.8,.2,1)}
.omx-tabbar[data-fx=fade] .omx-ind{display:none}
.omx-tabbar[data-fx=fade] .omx-on .omx-ic{background:var(--acc,#000);color:var(--on-acc,#fff);animation:omx-flash calc(.3s*var(--slow,1)) cubic-bezier(.3,1.5,.5,1)}
@keyframes omx-flash{from{transform:scale(.6);opacity:0}}
.omx-tabbar[data-fx=grow] .omx-ind{display:none}
.omx-tabbar[data-fx=grow] .omx-on .omx-ic{background:var(--acc,#000);color:var(--on-acc,#fff);animation:omx-pop calc(.46s*var(--slow,1)) cubic-bezier(.3,.7,.2,1)}
@keyframes omx-pop{from{clip-path:circle(0 at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}
.omx-tabbar[data-fx=steps] .omx-ind{top:5px;bottom:5px;left:calc(var(--t)*25% + 5px);width:calc(25% - 10px);background:var(--acc-tint,#eee);box-shadow:inset 0 0 0 1.5px var(--acc,#000);transition:left calc(.42s*var(--slow,1)) cubic-bezier(.3,1.35,.5,1)}
@media (prefers-reduced-motion: reduce){.omx-tx *,.omx-tabbar *{animation:none!important;transition:none!important}}
`;

const FX: { fx: TabFx; name: string; what: string }[] = [
  { fx: 'slide', name: 'A · у бік вкладки', what: 'Сторінка їде з боку натиснутої вкладки, стара відступає на третину й темнішає. Лінія над таб-баром їде слідом. 340 мс.' },
  { fx: 'fade', name: 'B · крізь білий', what: 'Стара гасне за 90 мс, нова проявляється з 96 % до 100 %. Без напрямку — вкладки рівні. Квадрат під іконкою спалахує. 310 мс.' },
  { fx: 'grow', name: 'C · виростає з вкладки', what: 'Нова сторінка виростає колом з натиснутої вкладки — як список, що виростає з кнопки (обрано 09.12). Стара осідає. 460 мс.' },
  { fx: 'steps', name: 'D · блоки сходинками', what: 'Стара гасне, блоки нової підіймаються по черзі через 45 мс. Лінза ковзає між вкладками з пружиною. ~500 мс.' },
];

function TabPhone({ fx, name, what, products, slow }: { fx: TabFx; name: string; what: string; products: LabProduct[]; slow: boolean }) {
  const [s, set] = useState({ cur: 0, prev: -1, d: 1, n: 0 });
  useEffect(() => {
    if (s.prev < 0) return;
    const n = s.n;
    const t = setTimeout(() => set((x) => (x.n === n ? { ...x, prev: -1 } : x)), (slow ? 4 : 1) * 650);
    return () => clearTimeout(t);
  }, [s.n, s.prev, slow]);
  const pick = (i: number) => set((x) => (i === x.cur ? x : { cur: i, prev: x.cur, d: i > x.cur ? 1 : -1, n: x.n + 1 }));
  const page = (i: number) => [<HomeRoot key="h" products={products} />, <CatalogRoot key="c" products={products} />, <AlertsRoot key="a" products={products} />, <ProfileRoot key="p" />][i];
  return (
    <div className="w-[390px] shrink-0 space-y-3">
      <div className="min-h-[84px] space-y-1">
        <div className="text-[17px] font-bold text-[#111]">{name}</div>
        <div className="text-[12px] leading-snug text-[#666]">{what}</div>
      </div>
      <div className="omx-tx flex h-[760px] flex-col overflow-hidden bg-white font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" data-fx={fx} data-slow={slow || undefined}>
        <div className="relative min-h-0 flex-1" style={{ '--d': s.d, '--x': `${s.cur * 25 + 12.5}%` } as CSSProperties}>
          {s.prev >= 0 && (
            <div key={`o${s.n}`} className="omx-pg omx-out">
              {page(s.prev)}
            </div>
          )}
          <div key={`i${s.n}`} className={`omx-pg ${s.n ? 'omx-in' : ''}`}>
            {page(s.cur)}
          </div>
        </div>
        <TabBar active={s.cur} onPick={pick} fx={fx} />
      </div>
    </div>
  );
}

export function TabMotionBoard({ products: all }: P) {
  const products = active(all);
  const [slow, setSlow] = useState(false);
  return (
    <Stage7>
      <style>{SCREEN_CSS}</style>
      <style>{TAB_CSS}</style>
      <style>{CONTROLS_CSS}</style>
      <div className="w-[1980px] space-y-6 bg-[#f4f4f4] p-10">
        <div className="flex items-center gap-4">
          <span className="text-[14px] text-[#555]">Тисніть вкладки внизу кожного телефона.</span>
          <button type="button" data-no-pan onClick={() => setSlow(!slow)} className={`flex items-center gap-2 border-[1.5px] px-3 py-1.5 text-[13px] font-semibold ${slow ? 'border-[var(--acc,#000)] bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'border-[#9a9a9a]'}`}>
            <G name="clock" size={16} />
            Повільно ×4
          </button>
        </div>
        <div className="flex gap-[60px]">
          {FX.map((f) => (
            <TabPhone key={f.fx} {...f} products={products} slow={slow} />
          ))}
        </div>
        <Head icon="info" size={14}>
          Зі «зменшеним рухом» сторінки міняються миттєво.
        </Head>
      </div>
    </Stage7>
  );
}
