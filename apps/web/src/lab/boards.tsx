'use client';

import { Fragment, type ReactNode } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { LOCALES, type Locale } from '@/i18n';
import { CARD_W, CardV2, CurrencyGlyph, Price, type LabProduct } from './card';
import { DIRECTION_NAMES, DIRECTIONS, DirectionSticker, KINDS } from './directions';
import { STICKER_NAMES, STICKERS, Sticker, type StickerType } from './stickers';

export interface Board {
  id: string;
  title: string;
  /** Місце на полотні, px */
  x: number;
  y: number;
  /** Що це й що вирішити — показується в правій панелі */
  note?: string;
  /** Відкладене: назва архівної групи внизу лівої панелі; «Усе» такі фрейми не показує */
  archive?: string;
  /** Версія: з якого фрейму виросла (на полотні — стрілка від нього) і що додали — підпис на стрілці */
  from?: string;
  change?: string;
  /** Стан гілки: живе — розвиваємо; частково — беремо окремі ідеї; попередня — старіша версія; тупик — далі не йдемо */
  status?: 'alive' | 'partial' | 'old' | 'dead';
  node: ReactNode;
}

/** Білий аркуш фрейму з відступами */
function Sheet({ children, width }: { children: ReactNode; width?: number }) {
  return (
    <div className="bg-surface p-8" style={{ width }}>
      {children}
    </div>
  );
}

const at = (list: LabProduct[], i: number) => list[i % list.length];

export function boards(products: LabProduct[], euro: LabProduct[]): Board[] {
  return [
    {
      id: 'directions',
      title: 'Напрями наклейок — оберіть стиль (A, B, C чи D)',
      x: 0,
      y: -560,
      note: 'Три прості стікери в чотирьох матеріалах. Ведіть мишею — світло рухається. Оберіть літеру, і за нею перемалюю весь набір.',
      node: (
        <Sheet>
          <div className="grid items-center gap-x-8 gap-y-6" style={{ gridTemplateColumns: '260px repeat(3, 110px)' }}>
            {DIRECTIONS.map((d) => (
              <Fragment key={d}>
                <div>
                  <div className="text-title-sm font-semibold">{DIRECTION_NAMES[d][0]}</div>
                  <div className="text-body-sm text-fg-muted">{DIRECTION_NAMES[d][1]}</div>
                </div>
                {KINDS.map((k, i) => (
                  <span key={k} className="grid h-24 place-items-center bg-page">
                    <DirectionSticker kind={k} dir={d} rotate={[-8, 6, -4][i]} />
                  </span>
                ))}
              </Fragment>
            ))}
          </div>
        </Sheet>
      ),
    },
    {
      id: 'stickers',
      title: 'Наклейки — набір (uk · en · de)',
      x: 0,
      y: 0,
      note: 'Матеріали — живі шейдери: голограма, золото, хром, емаль, крафт, малярна стрічка. Ведіть мишею — рухається світло. Круглі — верхні кути фото, ярлики — нижні.',
      node: (
        <Sheet>
          <div className="grid gap-x-4 gap-y-2" style={{ gridTemplateColumns: `40px repeat(${STICKERS.length}, 112px)` }}>
            <span />
            {STICKERS.map((t) => (
              <span key={t} className="text-caption text-fg-muted">
                {STICKER_NAMES[t]}
              </span>
            ))}
            {LOCALES.map((locale) => (
              <Row key={locale} locale={locale} />
            ))}
          </div>
        </Sheet>
      ),
    },
    {
      id: 'currency',
      title: 'Знак валюти й ціна-цінник',
      x: 1300,
      y: 0,
      note: 'Знак — темне старе золото на папері. Порядок знака й розділювач — з Intl за мовою: en «€1.19», de «1,19 €», uk «31,49 ₴».',
      node: (
        <Sheet width={600}>
          <div className="grid grid-cols-3 gap-6">
            {(
              [
                ['UAH', 'uk', 31.49],
                ['EUR', 'de', 1.19],
                ['EUR', 'en', 1.19],
                ['USD', 'en', 3.49],
                ['GBP', 'en', 2.75],
                ['PLN', 'uk', 7.99],
                ['JPY', 'en', 298],
              ] as const
            ).map(([cur, loc, v]) => (
              <div key={cur + loc} className="flex flex-col gap-2">
                <span className="text-caption text-fg-muted">
                  {cur} · {loc}
                </span>
                <Price value={v} currency={cur} locale={loc} />
              </div>
            ))}
            <div className="flex flex-col gap-2">
              <span className="text-caption text-fg-muted">Знак окремо</span>
              <span className="flex gap-2">
                {['₴', '€', '$', '£', 'zł', '¥'].map((s) => (
                  <CurrencyGlyph key={s} symbol={s} size={26} />
                ))}
              </span>
            </div>
          </div>
        </Sheet>
      ),
    },
    {
      id: 'radius',
      title: 'Радіуси — змішані й урівноважені',
      x: 1300,
      y: 380,
      note: 'Площини гострі, дрібне — ледь закруглене, чипи — пігулки. Токени radius {none 0, xs 2, sm 4, full} замість {sm 8, md 12, lg 16, xl 20}.',
      node: (
        <Sheet width={600}>
          <div className="grid grid-cols-4 gap-6">
            {(
              [
                ['none 0', 0, 'картки, фото, панелі'],
                ['xs 2', 2, 'цінник, id, штамп'],
                ['sm 4', 4, 'кнопки, поля'],
                ['full', 999, 'чипи, перемикачі'],
              ] as const
            ).map(([name, r, use]) => (
              <div key={name} className="flex flex-col gap-2">
                <div className="h-18 w-full border-[0.5px] border-line-strong bg-page" style={{ borderRadius: r === 999 ? 36 : r }} />
                <span className="font-semibold">{name}</span>
                <span className="text-caption text-fg-muted">{use}</span>
              </div>
            ))}
          </div>
        </Sheet>
      ),
    },
    {
      id: 'card-v2',
      title: 'Картка товару v2 — варіанти',
      x: 0,
      y: 600,
      note: 'Рамка 0,5 px, кути 0, ціна цінником, знизу id без розділювача: клік копіює повний id. Кути й зсуви наклейок — від id товару, тож щоразу ті самі.',
      node: (
        <Sheet>
          <div className="grid grid-cols-5 items-start gap-6">
            {(
              [
                [[], 'uk', 'Без наклейок'],
                [['discount'], 'uk', 'Знижка'],
                [['discount', 'cheapest'], 'uk', 'Знижка + найдешевше'],
                [['top'], 'uk', 'Топ'],
                [['hit'], 'uk', 'Хіт'],
                [['new', 'pricedrop'], 'uk', 'Нове + ціна знизилась'],
                [['oneplus', 'onlyhere'], 'uk', '1+1 + лише тут'],
                [['discount'], 'de', 'de · EUR'],
                [['new', 'cheapest'], 'en', 'en · EUR'],
                [['hit', 'onlyhere'], 'de', 'de · EUR'],
              ] as [StickerType[], Locale, string][]
            ).map(([stickers, locale, label], i) => (
              <div key={label + i} className="flex flex-col gap-2">
                <span className="text-caption text-fg-muted">{label}</span>
                <CardV2 product={locale === 'uk' ? at(products, i) : at(euro, i)} stickers={stickers} locale={locale} />
              </div>
            ))}
          </div>
        </Sheet>
      ),
    },
    {
      id: 'card-old',
      title: 'Було — поточна картка сайту',
      x: 1300,
      y: 700,
      note: 'Справжній компонент ProductCard з вітрини, для порівняння.',
      node: (
        <Sheet>
          {/* Посилання картки в лабораторії нікуди не ведуть */}
          <div className="flex gap-6" onClickCapture={(e) => e.preventDefault()}>
            {[0, 1].map((i) => {
              const p = at(products, i);
              return (
                <div key={p.id} style={{ width: CARD_W }}>
                  <ProductCard
                    card={{ id: p.id, href: '#', imageUrl: p.imageUrl, images: p.images, name: p.name, price: p.price, oldPrice: p.oldPrice, currency: p.currency, caption: p.chain, note: p.chains > 1 ? `найнижча з ${p.chains}` : undefined }}
                  />
                </div>
              );
            })}
          </div>
        </Sheet>
      ),
    },
    {
      id: 'home',
      title: 'Home — телефон 390, уся прокрутка',
      x: 2000,
      y: 0,
      note: 'Головна з карткою v2: «Гарячі пропозиції» — стрічка вбік, «Для вас» — masonry у дві колонки. Пунктир — край першого екрана (844).',
      node: <Home products={products} />,
    },
  ];
}

function Row({ locale }: { locale: Locale }) {
  return (
    <>
      <span className="self-center font-mono text-caption text-fg-muted">{locale}</span>
      {STICKERS.map((t, i) => (
        <span key={t} className="grid h-24 place-items-center bg-page">
          <Sticker type={t} locale={locale} rotate={((i * 7) % 11) - 5} />
        </span>
      ))}
    </>
  );
}

function Home({ products }: { products: LabProduct[] }) {
  const deals: StickerType[][] = [['discount'], ['discount', 'cheapest'], ['hit'], ['discount']];
  const feed: StickerType[][] = [['new'], ['top'], ['oneplus', 'onlyhere'], [], ['discount'], ['hit'], ['pricedrop'], ['cheapest'], [], ['new']];
  const cols: [number, StickerType[]][][] = [[], []];
  feed.forEach((s, i) => cols[i % 2].push([i + 4, s]));
  return (
    <div className="relative w-[390px] bg-surface pb-10">
      <div className="flex h-11 items-center justify-between px-6 text-body-sm font-semibold">
        <span>9:41</span>
        <span className="tabular-nums">5G ▮▮▮</span>
      </div>
      <div className="flex items-center justify-between px-4 py-2">
        <span className="text-title font-bold text-brand">OnniMart</span>
        <span className="grid size-9 place-items-center border-[0.5px] border-line-strong" style={{ borderRadius: 4 }}>
          🔔
        </span>
      </div>
      <div className="space-y-3 px-4 pb-4">
        <div className="flex h-11 items-center gap-2 border-[0.5px] border-line-strong px-3 text-fg-muted" style={{ borderRadius: 4 }}>
          ⌕ <span>Пошук товарів і брендів</span>
        </div>
        <div className="flex gap-2 overflow-hidden">
          {['Усе', 'Молочне', 'Напої', 'Солодощі', 'Овочі'].map((c, i) => (
            <span key={c} className={`shrink-0 rounded-full border-[0.5px] px-3 py-1.5 text-body-sm ${i === 0 ? 'border-fg bg-fg text-surface' : 'border-line-strong'}`}>
              {c}
            </span>
          ))}
        </div>
      </div>
      <h2 className="px-4 pb-3 text-title font-bold">Гарячі пропозиції</h2>
      <div className="flex gap-3 overflow-hidden px-4 pt-3 pb-6">
        {deals.map((s, i) => (
          <div key={i} className="shrink-0">
            <CardV2 product={at(products, i)} stickers={s} />
          </div>
        ))}
      </div>
      <h2 className="px-4 pb-3 text-title font-bold">Для вас</h2>
      <div className="flex gap-3 px-4 pt-3">
        {cols.map((col, c) => (
          <div key={c} className="flex flex-col gap-5">
            {col.map(([i, s]) => (
              <CardV2 key={i} product={at(products, i)} stickers={s} />
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-[844px] border-t border-dashed border-accent">
        <span className="absolute right-1 -top-4 text-caption text-accent">844 — край першого екрана</span>
      </div>
    </div>
  );
}

export interface PlaygroundState {
  product: number;
  stickers: StickerType[];
  locale: Locale;
  discount: number;
  /** '' — валюта товару */
  currency: string;
}

export function Playground({ products, state }: { products: LabProduct[]; state: PlaygroundState }) {
  const p = at(products, state.product);
  const product = state.currency ? { ...p, currency: state.currency } : p;
  return (
    <Sheet>
      <CardV2 product={product} stickers={state.stickers} locale={state.locale} discount={state.discount} />
    </Sheet>
  );
}

export function PlaygroundControls({ products, state, onChange }: { products: LabProduct[]; state: PlaygroundState; onChange: (s: PlaygroundState) => void }) {
  const field = 'w-full border-[0.5px] border-line-strong bg-surface px-2 py-1';
  return (
    <div className="space-y-3">
      <label className="block space-y-1">
        <span className="text-caption text-fg-muted">Товар</span>
        <select className={field} style={{ borderRadius: 4 }} value={state.product} onChange={(e) => onChange({ ...state, product: Number(e.target.value) })}>
          {products.map((p, i) => (
            <option key={p.id + i} value={i}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="space-y-1">
        <legend className="text-caption text-fg-muted">Наклейки</legend>
        {STICKERS.map((t) => (
          <label key={t} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={state.stickers.includes(t)}
              onChange={(e) => onChange({ ...state, stickers: e.target.checked ? [...state.stickers, t] : state.stickers.filter((x) => x !== t) })}
            />
            {STICKER_NAMES[t]}
          </label>
        ))}
      </fieldset>
      <div className="flex gap-2">
        {LOCALES.map((l) => (
          <button key={l} type="button" onClick={() => onChange({ ...state, locale: l })} className={`border-[0.5px] px-2 py-0.5 ${state.locale === l ? 'border-brand text-brand' : 'border-line-strong'}`} style={{ borderRadius: 4 }}>
            {l}
          </button>
        ))}
      </div>
      <label className="block space-y-1">
        <span className="text-caption text-fg-muted">Знижка, %</span>
        <input type="number" min={1} max={99} className={field} style={{ borderRadius: 4 }} value={state.discount} onChange={(e) => onChange({ ...state, discount: Number(e.target.value) || 1 })} />
      </label>
      <label className="block space-y-1">
        <span className="text-caption text-fg-muted">Валюта</span>
        <select className={field} style={{ borderRadius: 4 }} value={state.currency} onChange={(e) => onChange({ ...state, currency: e.target.value })}>
          <option value="">як у товару</option>
          {['UAH', 'EUR', 'USD', 'GBP', 'PLN', 'JPY'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
