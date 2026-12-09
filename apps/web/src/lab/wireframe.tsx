'use client';

import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react';
import type { LabProduct } from './card';
import { Glyph, type IconName } from './icons';
import { LensTabs, Odometer, ReelGroup } from './motion';
import { accentVars, type PaletteName } from './accent';
import { customVars, useAccent } from './wheel';
import { medeoSans } from './fonts';
import { COUNTRIES, CURRENCIES, LoopCats, MENUS_CSS, SearchShell, Select } from './menus';

/** Етап каркаса: що вже додано поверх розмітки. Кожен етап — окремий фрейм, старі лишаються. */
/** palette — готова гілка; custom — акцент із кола «Палітра 3», змінюється наживо */
export type Stage = { motion: boolean; icons: boolean; live: boolean; palette?: PaletteName; custom?: boolean };
export const STAGES = {
  base: { motion: false, icons: false, live: false },
  motion: { motion: true, icons: false, live: false },
  icons: { motion: true, icons: true, live: false },
  live: { motion: true, icons: true, live: true },
  ocean: { motion: true, icons: true, live: true, palette: 'ocean' },
  sky: { motion: true, icons: true, live: true, palette: 'sky' },
  ocean2: { motion: true, icons: true, live: true, palette: 'ocean2' },
  sky2: { motion: true, icons: true, live: true, palette: 'sky2' },
  custom: { motion: true, icons: true, live: true, custom: true },
} satisfies Record<string, Stage>;
const StageCtx = createContext<Stage>(STAGES.live);
const useStage = () => useContext(StageCtx);

/** Іконка з набору етапу: до «живих» — набір 1 без руху, далі — набір 2, що відгукується на дотик */
export function G({ idle, ...props }: { name: IconName; size?: number; className?: string; idle?: boolean }) {
  const { live } = useStage();
  return <Glyph {...props} v={live ? 2 : 1} live={live} idle={live && idle} />;
}

/**
 * Каркаси сторінок (wireframes): лише чорний, білий і сірі. Мета — розмітка: які блоки, у якому
 * порядку, якого розміру й ваги. Без кольору, шрифтових рішень і декору — їх додамо, коли
 * структура влаштує. Пояснення блоків — у легенді праворуч від сторінки, згори вниз.
 */

export const fmt = (v: number, currency: string) => `${v.toFixed(2).replace('.', ',')} ${currency === 'EUR' ? '€' : '₴'}`;

/** Ціна: з рухом — лічильник, що прокручує цифри; без — звичайний текст */
function Num({ text, className = '' }: { text: string; className?: string }) {
  return useStage().motion ? <Odometer text={text} className={className} /> : <span className={`tabular-nums ${className}`}>{text}</span>;
}

/** Країна й валюта; з живими іконками — два окремі перемикачі */
function Country({ small }: { small?: boolean }) {
  const { icons, live } = useStage();
  const box = `flex items-center gap-1 border border-[#cfcfcf] ${small ? 'px-2 py-1 text-[12px]' : 'px-2.5 py-1.5 text-[13px]'}`;
  const i = small ? 14 : 16;
  if (live)
    return (
      <span className="flex gap-1.5">
        <span data-press data-no-pan className={box} title="Країна">
          <G name="flag" size={i} />
          UA
          <G name="down" size={i - 2} />
        </span>
        <span data-press data-no-pan className={box} title="Валюта">
          <G name="currency" size={i} />₴
          <G name="down" size={i - 2} />
        </span>
      </span>
    );
  return (
    <span className={`flex items-center gap-1 border border-[#cfcfcf] ${small ? 'px-2 py-1 text-[12px]' : 'px-2.5 py-1.5 text-[13px]'}`}>
      {icons && <G name="globe" size={small ? 14 : 16} />}
      UA · ₴{icons ? <G name="down" size={small ? 12 : 14} /> : ' ▾'}
    </span>
  );
}

/** Місце під фото: сіра плашка з діагоналями */
export function Img({ className = '', label }: { className?: string; label?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#ececec] ${className}`}>
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
        <path d="M0 0L100 100M100 0L0 100" stroke="#cfcfcf" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
      </svg>
      {label && <span className="absolute inset-x-0 bottom-2 text-center text-[11px] text-[#8a8a8a]">{label}</span>}
    </div>
  );
}

/** Блок сторінки; `n` — його місце в легенді (у коді, на макеті номерів немає) */
function Block({ children, className = '' }: { n: number; children: ReactNode; className?: string }) {
  return <div className={`relative ${className}`}>{children}</div>;
}

function Title({ children, action }: { children: ReactNode; action?: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="text-[19px] font-bold text-[#111]">{children}</h2>
      {action && <TitleAction>{action}</TitleAction>}
    </div>
  );
}

function TitleAction({ children }: { children: ReactNode }) {
  const { icons } = useStage();
  return icons ? (
    <span className="flex items-center gap-0.5 text-[13px] font-semibold text-[var(--acc-text,#111)]">
      {children}
      <G name="next" size={14} />
    </span>
  ) : (
    <span className="text-[13px] font-semibold text-[#111] underline underline-offset-4">{children}</span>
  );
}

function Chip({ children, active, sub }: { children: ReactNode; active?: boolean; sub?: string }) {
  return (
    <span className={`flex shrink-0 flex-col items-center justify-center border px-3 py-1.5 text-[13px] ${active ? 'border-[var(--acc,#000)] bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'border-[#cfcfcf] bg-white text-[#333]'}`}>
      <span className="font-medium whitespace-nowrap">{children}</span>
      {sub && <span className={`text-[11px] tabular-nums ${active ? 'text-[var(--on-acc,#fff)] opacity-70' : 'text-[#8a8a8a]'}`}>{sub}</span>}
    </span>
  );
}

export function Btn({ children, primary, wide }: { children: ReactNode; primary?: boolean; wide?: boolean }) {
  return (
    <span className={`flex h-11 items-center justify-center px-5 text-[14px] font-semibold ${wide ? 'w-full' : ''} ${primary ? 'bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'border border-[var(--acc-text,#111)] text-[var(--acc-text,#111)]'}`}>
      {children}
    </span>
  );
}

/** Іконка: на етапі без іконок — квадрат-заглушка із символом, далі — справжня іконка з набору */
function Icon({ g, name, size = 24, idle }: { g: string; name: IconName; size?: number; idle?: boolean }) {
  const { icons } = useStage();
  if (icons) {
    // Великі (на фото) — на білому квадраті, щоб читались на будь-якому тлі
    const boxed = size >= 26;
    return (
      <span data-press data-no-pan className={`inline-flex shrink-0 items-center justify-center text-[#111] ${boxed ? 'bg-white' : ''}`} style={{ width: size, height: size }}>
        <G name={name} size={boxed ? Math.round(Math.min(24, size * 0.62)) : size} idle={idle} />
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center justify-center border border-[#9a9a9a] text-[11px] text-[#6b6b6b]" style={{ width: size, height: size }}>
      {g}
    </span>
  );
}

/** Картка товару в каркасі */
export function Card({ p, discount }: { p: LabProduct; discount?: boolean }) {
  const sale = p.oldPrice !== null && p.oldPrice > p.price;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <Img className="aspect-square w-full" />
        {discount && sale && (
          <span className="absolute top-2 left-2 bg-black px-1.5 py-0.5 text-[12px] font-bold text-white tabular-nums">−{Math.round((1 - p.price / p.oldPrice!) * 100)}%</span>
        )}
        <span className="absolute top-2 right-2">
          <Icon g="♡" name="heart" size={26} />
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-[17px] font-bold text-[#111] tabular-nums">{fmt(p.price, p.currency)}</span>
        {sale && <span className="text-[12px] text-[#8a8a8a] line-through tabular-nums">{fmt(p.oldPrice!, p.currency)}</span>}
      </div>
      <span className="line-clamp-2 text-[13px] leading-snug text-[#333]">{p.name}</span>
      <span className="text-[12px] text-[#767676]">
        {p.chain}
        {p.chains > 1 && ` · найнижча з ${p.chains}`}
      </span>
    </div>
  );
}

/**
 * Шрифт, обраний 09.12: Medeo Sans 400 — уся інформація й ціни; Sans 800 дисплейний (opsz 32, трекінг −0,035em) —
 * заголовки, логотип. Стилістичні набори ss03–ss06, нуль без риски.
 */
const MEDEO_CSS = `
.om-medeo, .om-medeo .font-sans { font-family: var(--f-medeo), system-ui, sans-serif; font-feature-settings: 'ss03', 'ss04', 'ss05', 'ss06'; }
.om-medeo h1, .om-medeo h2, .om-medeo [data-accent] { font-weight: 800; font-variation-settings: 'opsz' 32; letter-spacing: -0.035em; }
`;

/** Обгортка з акцентом із кола і шрифтом Medeo: лише для живої гілки, старі етапи лишаються як були */
function CustomAccent({ children }: { children: ReactNode }) {
  return (
    <div className={`${medeoSans.variable} om-medeo`} style={customVars(useAccent())}>
      <style>{MEDEO_CSS}</style>
      {children}
    </div>
  );
}

/** Етап 7 (свій акцент, Medeo, живі іконки) для інших екранів лабораторії */
export function Stage7({ children }: { children: ReactNode }) {
  return (
    <StageCtx.Provider value={STAGES.custom}>
      <CustomAccent>{children}</CustomAccent>
    </StageCtx.Provider>
  );
}

const Scope = ({ custom, children }: { custom?: boolean; children: ReactNode }) => (custom ? <CustomAccent>{children}</CustomAccent> : <>{children}</>);

/** Сторінка + легенда праворуч */
function Page({ width, legend, stage, children }: { width: number; legend: string[]; stage: Stage; children: ReactNode }) {
  return (
    <StageCtx.Provider value={stage}>
    <Scope custom={stage.custom}>
    <div className="flex items-start gap-8" style={accentVars(stage.palette)}>
      <div className="bg-white font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" style={{ width }}>
        {children}
      </div>
      <div className="w-64 bg-white p-4 text-[13px] leading-snug text-[#333] shadow-[0_0_0_1px_#cfcfcf]">
        <div className="mb-2.5 text-[12px] font-semibold text-[#767676]">Блоки згори вниз</div>
        <ul className="space-y-2.5">
          {legend.map((t, i) => (
            <li key={i} className="border-l-2 border-[#cfcfcf] pl-2">
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
    </Scope>
    </StageCtx.Provider>
  );
}

const CATEGORIES = ['Усе', 'Молочне', 'Напої', 'Солодощі', 'Бакалія', 'Фрукти й овочі', 'Мʼясо', 'Побут'];

const TABS: [string, IconName][] = [
  ['Головна', 'home'],
  ['Каталог', 'catalog'],
  ['Сповіщення', 'bell'],
  ['Профіль', 'user'],
];

function TabBar() {
  const { icons } = useStage();
  return (
    <div className="grid grid-cols-4 border-t border-[#cfcfcf] bg-white">
      {TABS.map(([t, g], i) => (
        <span key={t} data-press data-no-pan className={`flex select-none flex-col items-center gap-1 py-2 text-[11px] ${i === 0 ? 'font-semibold text-[var(--acc-text,#111)]' : 'text-[#8a8a8a]'}`}>
          {icons ? <G name={g} size={22} /> : <span className={`h-5 w-5 ${i === 0 ? 'bg-black' : 'border border-[#9a9a9a]'}`} />}
          {t}
        </span>
      ))}
    </div>
  );
}

/** Рядок довіри: мережі й коли оновлено */
function Trust({ children }: { children: ReactNode }) {
  return (
    <>
      {useStage().icons ? <G name="clock" size={16} idle /> : <span className="h-2 w-2 bg-black" />}
      {children}
    </>
  );
}

/** Кнопка сканера біля пошуку */
function ScanButton() {
  return <span className="flex h-11 w-11 items-center justify-center bg-[var(--acc,#000)] text-[13px] text-[var(--on-acc,#fff)]">{useStage().icons ? <G name="scan" size={22} /> : '▥'}</span>;
}

/** Заголовок блоку; на етапі іконок — з іконкою зліва */
export function Head({ icon, children, size = 16 }: { icon: IconName; children: ReactNode; size?: number }) {
  return (
    <div data-accent className="flex items-center gap-2 font-bold" style={{ fontSize: size }}>
      {useStage().icons && <G name={icon} size={size + 2} />}
      {children}
    </div>
  );
}

function DesktopHeader() {
  return (
    <div className="flex h-16 items-center gap-6 border-b border-[#cfcfcf] px-8">
      <span data-accent className="text-[19px] font-bold">OnniMart</span>
      <div className="flex h-10 max-w-[560px] flex-1 items-center gap-2 border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">
        <Icon g="⌕" name="search" size={18} />
        <span className="flex-1">Пошук товару, бренду або штрихкоду</span>
        <Icon g="▥" name="scan" size={22} />
      </div>
      <span className="ml-auto">
        <Country />
      </span>
      <Icon g="◎" name="bell" size={24} idle />
      <Btn>Увійти</Btn>
    </div>
  );
}

function Footer() {
  return (
    <div className="grid grid-cols-4 gap-8 border-t border-[#cfcfcf] bg-[#f5f5f5] px-8 py-8 text-[13px] text-[#555]">
      {[
        ['OnniMart', 'Порівняння цін 14 мереж України й Німеччини'],
        ['Каталог', 'Категорії · Знижки · Сканер'],
        ['Акаунт', 'Обране · Переглянуте · Сповіщення'],
        ['Про сервіс', 'Як ми рахуємо ціни · Мережі · Приватність'],
      ].map(([h, t]) => (
        <div key={h} className="space-y-1.5">
          <div className="font-semibold text-[#111]">{h}</div>
          <div>{t}</div>
        </div>
      ))}
    </div>
  );
}

const at = (list: LabProduct[], i: number) => list[i % list.length];

/* ——— Головна ——— */

export function HomeMobile({ products, stage = STAGES.icons }: { products: LabProduct[]; stage?: Stage }) {
  const deals = products.filter((p) => p.oldPrice !== null && p.oldPrice > p.price);
  const hot = deals.length >= 3 ? deals : products;
  // Етап 7: обраний рух (09.12) — список вибору C, пошук на весь екран B, нескінченна стрічка категорій E3
  const [pick, setPick] = useState({ i: 0, dir: 1, n: 0 });
  const live = !!stage.custom;
  const header = (
    <Block n={1} className="flex items-center justify-between py-1">
      <span data-accent className="text-[19px] font-bold">OnniMart</span>
      <span className="flex items-center gap-2">
        {live ? (
          <span className="flex gap-1.5">
            <Select small kind="grow" icon="flag" title="Країна" opts={COUNTRIES} />
            <Select small kind="grow" icon="currency" title="Валюта" opts={CURRENCIES} />
          </span>
        ) : (
          <Country small />
        )}
        <Icon g="◎" name="bell" size={24} idle />
      </span>
    </Block>
  );
  const best = (
    <Block n={6} className="space-y-3">
      <Title>Найвигідніше в кількох мережах</Title>
      <div key={pick.n} className="grid grid-cols-2 gap-x-3 gap-y-5">
        {[3, 4, 5, 6].map((i, j) => (
          <div key={i} className={pick.n ? 'om-card-in' : ''} data-dir={pick.dir} style={{ '--i': j } as CSSProperties}>
            <Card p={at(products, i + pick.i * 2)} />
          </div>
        ))}
      </div>
    </Block>
  );
  const rest = (
    <>
      <Block n={4} className="flex items-center gap-2 bg-[var(--acc-tint,#f5f5f5)] px-3 py-2.5 text-[12px] text-[#555]">
        <Trust>Ціни 14 мереж · оновлено сьогодні о 08:40</Trust>
      </Block>
      <Block n={5} className="space-y-3">
        <Title action="Усі">Гарячі знижки</Title>
        <div className="-mx-4 flex gap-3 overflow-hidden px-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-[150px] shrink-0">
              <Card p={at(hot, i)} discount />
            </div>
          ))}
        </div>
      </Block>
      {best}
      <Block n={7} className="space-y-2">
        <Title action="Усі">Ви переглядали</Title>
        {[7, 8].map((i) => {
          const p = at(products, i);
          return (
            <div key={i} className="flex items-center gap-3 border-b border-[#e5e5e5] py-2">
              <Img className="h-12 w-12" />
              <span className="line-clamp-1 flex-1 text-[13px]">{p.name}</span>
              <span className="text-[14px] font-bold tabular-nums">{fmt(p.price, p.currency)}</span>
              {stage.icons && <G name="next" size={16} className="text-[#9a9a9a]" />}
            </div>
          );
        })}
      </Block>
    </>
  );
  return (
    <Page
      stage={stage}
      width={390}
      legend={[
        live ? 'Шапка: логотип, країна й валюта — списки виростають з кнопки; сповіщення.' : 'Шапка: логотип, країна й валюта (UA · ₴), сповіщення.',
        live ? 'Пошук на весь екран: шапка згортається, сканер поступається «Скасувати», замість сторінки — підказки.' : 'Пошук — головна дія; праворуч сканер штрихкоду.',
        live ? 'Категорії: нескінченна стрічка, вибрана посередині, краї розмиті; тягніть або тисніть — «Найвигідніше» їде в бік перемикання.' : 'Категорії: стрічка, гортається вбік.',
        'Довіра: скільки мереж і коли оновлено.',
        'Гарячі знижки: стрічка вбік, на картці — відсоток знижки.',
        'Найвигідніше в кількох мережах: дві колонки, нескінченна стрічка.',
        'Переглянуте: компактні рядки, щоб повернутися до товару.',
        'Таб-бар: чотири розділи.',
      ]}
    >
      {live ? (
        <div className="om-menus flex flex-col px-4 pt-4 pb-6">
          <style>{MENUS_CSS}</style>
          <SearchShell bleed header={<div className="pb-6">{header}</div>}>
            <div className="flex flex-col gap-6 pt-5">
              <Block n={3} className="-mx-4">
                <LoopCats mode="blur" cats={CATEGORIES} grid={false} initial={pick.i} onPick={(c, dir) => setPick((p) => ({ i: CATEGORIES.indexOf(c), dir, n: p.n + 1 }))} />
              </Block>
              {rest}
            </div>
          </SearchShell>
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-4 pt-4 pb-6">
          {header}
          <Block n={2} className="flex gap-2">
            <div className="flex h-11 flex-1 items-center gap-2 border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">
              <Icon g="⌕" name="search" size={18} />
              Пошук товару або бренду
            </div>
            <ScanButton />
          </Block>
          <Block n={3} className="-mx-4 flex gap-2 overflow-hidden px-4 py-0.5">
            {CATEGORIES.map((c, i) => (
              <Chip key={c} active={i === 0}>
                {c}
              </Chip>
            ))}
          </Block>
          {rest}
        </div>
      )}
      <Block n={8}>
        <TabBar />
      </Block>
    </Page>
  );
}

export function HomeDesktop({ products, stage = STAGES.icons }: { products: LabProduct[]; stage?: Stage }) {
  const deals = products.filter((p) => p.oldPrice !== null && p.oldPrice > p.price);
  const hot = deals.length >= 6 ? deals : products;
  return (
    <Page
      stage={stage}
      width={1280}
      legend={[
        'Шапка: пошук на всю ширину центру, країна й валюта, сповіщення, вхід.',
        'Категорії одним рядком.',
        'Довіра: мережі й час оновлення.',
        'Гарячі знижки: шість у ряд.',
        'Найвигідніше в кількох мережах: сітка 6 колонок.',
        'Переглянуте: рядок мініатюр.',
        'Підвал: розділи й пояснення, як рахуємо ціни.',
      ]}
    >
      <Block n={1}>
        <DesktopHeader />
      </Block>
      <div className="flex flex-col gap-8 px-8 py-6">
        <Block n={2} className="flex gap-2">
          {CATEGORIES.map((c, i) => (
            <Chip key={c} active={i === 0}>
              {c}
            </Chip>
          ))}
        </Block>
        <Block n={3} className="flex items-center gap-2 bg-[var(--acc-tint,#f5f5f5)] px-4 py-3 text-[13px] text-[#555]">
          <Trust>Ціни 14 мереж України й Німеччини · оновлено сьогодні о 08:40</Trust>
        </Block>
        <Block n={4} className="space-y-3">
          <Title action="Усі знижки">Гарячі знижки</Title>
          <div className="grid grid-cols-6 gap-5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Card key={i} p={at(hot, i)} discount />
            ))}
          </div>
        </Block>
        <Block n={5} className="space-y-3">
          <Title>Найвигідніше в кількох мережах</Title>
          <div className="grid grid-cols-6 gap-x-5 gap-y-7">
            {Array.from({ length: 12 }, (_, i) => (
              <Card key={i} p={at(products, i + 6)} />
            ))}
          </div>
        </Block>
        <Block n={6} className="space-y-3">
          <Title action="Усі">Ви переглядали</Title>
          <div className="flex gap-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Img key={i} className="h-24 w-24" />
            ))}
          </div>
        </Block>
      </div>
      <Block n={7}>
        <Footer />
      </Block>
    </Page>
  );
}

/* ——— Сторінка товару ——— */

const UA_CHAINS = ['Сільпо', 'NOVUS', 'Ашан', 'METRO', 'VARUS', 'ЕКО маркет', 'МегаМаркет'];
const DE_CHAINS = ['Lidl', 'Kaufland', 'PENNY', 'ALDI SÜD', 'ALDI Nord', 'Globus', 'NORMA'];

/** Фасування й смаки — приклади; k — у скільки разів ціна відрізняється від базової */
const PACKS = [
  { label: '0,33 л', litres: 0.33, k: 0.72 },
  { label: '0,5 л', litres: 0.5, k: 1 },
  { label: '1 л', litres: 1, k: 1.62 },
  { label: '1,75 л', litres: 1.75, k: 2.35 },
];
const FLAVOURS = [
  { label: 'Original', k: 1 },
  { label: 'Zero', k: 1 },
  { label: 'Cherry', k: 1.06 },
  { label: 'Vanilla', k: 1.06 },
];

/** Вибір на сторінці товару: фасування й смак змінюють ціну */
function useChoice() {
  const [pack, setPack] = useState(1);
  const [flavour, setFlavour] = useState(1);
  return { pack, setPack, flavour, setFlavour, k: PACKS[pack].k * FLAVOURS[flavour].k };
}
type Choice = ReturnType<typeof useChoice>;

/** Ціни мереж: мінімальна — справжня, решта — ілюстративні */
function offers(p: LabProduct, k = 1) {
  const names = (p.currency === 'EUR' ? DE_CHAINS : UA_CHAINS).filter((c) => c !== p.chain);
  const n = Math.max(3, Math.min(p.chains, 6));
  const base = p.price * k;
  return [
    { chain: p.chain, price: base, old: p.oldPrice && p.oldPrice * k },
    ...names.slice(0, n - 1).map((chain, i) => ({ chain, price: base * (1.04 + i * 0.05), old: i === 1 ? base * 1.3 : null })),
  ];
}

function BestPrice({ p, k, big = 32 }: { p: LabProduct; k: number; big?: number }) {
  const list = offers(p, k), max = list[list.length - 1].price;
  return (
    <div className="space-y-1">
      <div className="text-[12px] font-semibold tracking-wide text-[#767676] uppercase">Найнижча ціна зараз</div>
      <div className="flex items-baseline gap-3">
        <span className="font-bold tabular-nums" style={{ fontSize: big }}>
          <Num text={fmt(list[0].price, p.currency)} />
        </span>
        <span className="flex items-center gap-1 text-[14px] text-[#555]">
          {useStage().icons && <G name="store" size={16} />}у {p.chain}
        </span>
      </div>
      <div className="text-[13px] text-[#555] tabular-nums">
        ще в {list.length - 1} мережах — до <Num text={fmt(max, p.currency)} />
      </div>
    </div>
  );
}

/** Вибір одного з кількох: з рухом — лінза, без — статичні чипи */
function Choose({ items, value, onChange, label, stretch }: { items: { label: string; sub?: string }[]; value: number; onChange: (i: number) => void; label: string; stretch?: boolean }) {
  if (useStage().motion) return <LensTabs label={label} items={items} value={value} onChange={onChange} stretch={stretch} />;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it, i) => (
        <Chip key={it.label} active={i === value} sub={it.sub}>
          {it.label}
        </Chip>
      ))}
    </div>
  );
}

function Packs({ p, c }: { p: LabProduct; c: Choice }) {
  const per = PACKS.map((x) => (p.price * x.k * FLAVOURS[c.flavour].k) / x.litres);
  const best = per.indexOf(Math.min(...per));
  const items = PACKS.map((x, i) => ({ label: x.label, sub: `${fmt(per[i], p.currency)}/л${i === best ? ' ·' : ''}` }));
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-semibold text-[#555]">Фасування · крапка — найвигідніше за літр</div>
      <Choose label="Фасування" items={items} value={c.pack} onChange={c.setPack} stretch />
    </div>
  );
}

function Flavours({ c }: { c: Choice }) {
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-semibold text-[#555]">Смак</div>
      <Choose label="Смак" items={FLAVOURS} value={c.flavour} onChange={c.setFlavour} />
    </div>
  );
}

function ChainRows({ p, k }: { p: LabProduct; k: number }) {
  const { icons } = useStage();
  return (
    <div>
      {offers(p, k).map((o, i) => (
        <div key={o.chain} className={`flex items-center gap-3 border-b border-[#e5e5e5] px-2 py-3 ${i === 0 ? 'bg-[var(--acc-tint,#f5f5f5)]' : ''}`}>
          <Img className="h-9 w-9" />
          <div className="flex-1">
            <div className="text-[14px] font-semibold">{o.chain}</div>
            <div className="text-[12px] text-[#8a8a8a]">{i === 0 ? 'найдешевше · ' : ''}оновлено сьогодні</div>
          </div>
          {o.old && <span className="border border-black px-1 text-[11px] font-bold tabular-nums">−{Math.round((1 - o.price / o.old) * 100)}%</span>}
          <div className="text-right">
            <Num text={fmt(o.price, p.currency)} className="text-[15px] font-bold" />
            {o.old && <div className="text-[11px] text-[#8a8a8a] line-through tabular-nums">{fmt(o.old, p.currency)}</div>}
          </div>
          {icons ? <G name="next" size={18} className="text-[#9a9a9a]" /> : <span className="text-[#9a9a9a]">›</span>}
        </div>
      ))}
    </div>
  );
}

const RANGES = [{ label: '30 днів' }, { label: '90 днів' }, { label: 'Рік' }];

function History({ h = 150 }: { h?: number }) {
  const [range, setRange] = useState(0);
  const { motion } = useStage();
  const W = 340, line = (k: number, s: number) =>
    Array.from({ length: 31 }, (_, i) => `${i ? 'L' : 'M'}${((i / 30) * W).toFixed(1)} ${(h * (0.3 + k * 0.18) + Math.sin(i * (s + range * 0.23)) * (8 + range * 4) + (i > 20 - range * 6 && k === 0 ? 18 : 0)).toFixed(1)}`).join('');
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Head icon="chart">Історія ціни</Head>
        {motion ? (
          <LensTabs label="Період" size="sm" items={RANGES} value={range} onChange={setRange} />
        ) : (
          <div className="flex border border-[#cfcfcf] text-[12px]">
            {RANGES.map((t, i) => (
              <span key={t.label} className={`px-2.5 py-1 ${i === 0 ? 'bg-[var(--acc,#000)] text-[var(--on-acc,#fff)]' : 'text-[#555]'}`}>
                {t.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${h}`} className="w-full" style={{ height: h }} preserveAspectRatio="none" aria-hidden>
        {[0.25, 0.5, 0.75].map((f) => (
          <path key={f} d={`M0 ${h * f}H${W}`} stroke="#e5e5e5" />
        ))}
        <path d={line(2, 0.4)} fill="none" stroke="#cfcfcf" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <path d={line(1, 0.7)} fill="none" stroke="#9a9a9a" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <path d={line(0, 0.5)} fill="none" style={{ stroke: 'var(--acc-text,#111)' }} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex gap-4 text-[12px] text-[#555]">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-[var(--acc-text,#111)]" />
          найдешевша мережа
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-[#9a9a9a]" />
          інші
        </span>
      </div>
    </div>
  );
}

const KOP = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, '0'));

export function Track({ p, k }: { p: LabProduct; k: number }) {
  const top = Math.ceil(p.price * k);
  const whole = Array.from({ length: top }, (_, i) => String(i + 1));
  const [any, setAny] = useState(true);
  const [w, setW] = useState(Math.max(0, Math.floor(top * 0.85) - 1));
  const [c, setC] = useState(0);
  const { motion, icons } = useStage();
  const radio = (on: boolean, label: string, pick: () => void) => (
    <button type="button" role="radio" aria-checked={on} onClick={pick} className="flex items-center gap-2 text-left">
      <span className={`h-4 w-4 shrink-0 rounded-full ${on ? 'border-[5px] border-[var(--acc-text,#111)]' : 'border border-[#9a9a9a]'}`} />
      {label}
    </button>
  );
  return (
    <div className="space-y-3 border border-[#9a9a9a] p-4">
      <Head icon="bell">Стежити за ціною</Head>
      {!motion ? (
        <div className="space-y-2 text-[14px]">
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border-[5px] border-[var(--acc-text,#111)]" />
            Будь-яка знижка
          </div>
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border border-[#9a9a9a]" />
            Нижче за
            <span className="w-24 border border-[#9a9a9a] px-2 py-1 text-[#8a8a8a] tabular-nums">{fmt(w + 1, p.currency)}</span>
          </div>
        </div>
      ) : (
      <div className="flex items-center justify-between gap-3 text-[14px]">
        <div role="radiogroup" aria-label="Коли сповістити" className="space-y-3">
          {radio(any, 'Будь-яка знижка', () => setAny(true))}
          {radio(!any, 'Нижче за', () => setAny(false))}
        </div>
        <div className={any ? 'opacity-40' : ''} onPointerDown={() => setAny(false)}>
          <ReelGroup
            label="Поріг ціни"
            row={28}
            rows={5}
            suffix={p.currency === 'EUR' ? '€' : '₴'}
            reels={[
              { label: p.currency === 'EUR' ? 'Євро' : 'Гривні', items: whole.map((x) => x.padStart(String(top).length, '\u2007')), value: Math.min(w, whole.length - 1), onChange: setW, width: 48 },
              { label: p.currency === 'EUR' ? 'Центи' : 'Копійки', items: KOP, value: c, onChange: setC, width: 40 },
            ]}
          />
        </div>
      </div>
      )}
      <Btn primary wide>
        {icons && <G name="bell" size={18} className="mr-2" />}
        Стежити
      </Btn>
    </div>
  );
}

export function ProductMobile({ products, stage = STAGES.icons }: { products: LabProduct[]; stage?: Stage }) {
  const p = products[0];
  const c = useChoice();
  return (
    <Page
      stage={stage}
      width={390}
      legend={[
        'Фото на всю ширину; поверх — назад і в обране. Крапки — кілька фото.',
        'Шлях у каталозі, бренд, назва.',
        'Головне: найнижча ціна, де саме, діапазон і ціна за літр.',
        stage.motion ? 'Фасування з ціною за літр: лінза перепливає до вибраного, ціни вище й нижче прокручуються.' : 'Фасування з ціною за одиницю; найвигідніше позначено.',
        stage.motion ? 'Смаки того самого товару — та сама лінза.' : 'Смаки того самого товару.',
        'Ціни в усіх мережах: найдешевша зверху, знижки видно.',
        stage.motion ? 'Історія ціни: найдешевша мережа — товстою лінією; період — лінзою.' : 'Історія ціни: найдешевша мережа — товстою лінією.',
        stage.motion ? 'Стежити за ціною: будь-яка знижка або поріг на барабанах (тягніть, кидайте, колесо, стрілки).' : 'Стежити за ціною: будь-яка знижка або поріг.',
        'Схожі товари: дві колонки.',
        'Таб-бар.',
      ]}
    >
      <Block n={1} className="relative">
        <Img className="aspect-square w-full" label="фото товару" />
        <span className="absolute top-3 left-3">
          <Icon g="‹" name="back" size={36} />
        </span>
        <span className="absolute top-3 right-3 flex gap-2">
          {stage.icons && <Icon g="⇪" name="share" size={36} />}
          <Icon g="♡" name="heart" size={36} />
        </span>
        <span className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === 0 ? 'bg-[var(--acc-text,#111)]' : 'bg-[#bdbdbd]'}`} />
          ))}
        </span>
      </Block>
      <div className="flex flex-col gap-6 px-4 pt-5 pb-6">
        <Block n={2} className="space-y-1.5">
          <div className="text-[12px] text-[#8a8a8a]">Каталог / Напої / Газовані</div>
          {p.brand && <div className="text-[12px] font-semibold tracking-wide text-[#555] uppercase">{p.brand}</div>}
          <h1 className="text-[22px] leading-tight font-bold">{p.name}</h1>
        </Block>
        <Block n={3}>
          <BestPrice p={p} k={c.k} />
        </Block>
        <Block n={4}>
          <Packs p={p} c={c} />
        </Block>
        <Block n={5}>
          <Flavours c={c} />
        </Block>
        <Block n={6} className="space-y-2">
          <Head icon="store">Ціни в мережах</Head>
          <ChainRows p={p} k={c.k} />
        </Block>
        <Block n={7}>
          <History />
        </Block>
        <Block n={8}>
          <Track p={p} k={c.k} />
        </Block>
        <Block n={9} className="space-y-3">
          <Title>Схожі товари</Title>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} p={at(products, i)} />
            ))}
          </div>
        </Block>
      </div>
      <Block n={10}>
        <TabBar />
      </Block>
    </Page>
  );
}

export function ProductDesktop({ products, stage = STAGES.icons }: { products: LabProduct[]; stage?: Stage }) {
  const p = products[0];
  const c = useChoice();
  return (
    <Page
      stage={stage}
      width={1280}
      legend={[
        'Шапка, як на головній.',
        'Шлях у каталозі.',
        'Галерея: велике фото й мініатюри; ліва колонка прилипає при прокрутці.',
        'Бренд, назва, в обране.',
        'Найнижча ціна, де, діапазон, ціна за літр.',
        'Фасування й смаки.',
        'Стежити за ціною.',
        'Ціни в усіх мережах — таблиця.',
        'Історія ціни поруч із таблицею.',
        'Схожі товари: шість у ряд.',
        'Підвал.',
      ]}
    >
      <Block n={1}>
        <DesktopHeader />
      </Block>
      <div className="flex flex-col gap-8 px-8 py-6">
        <Block n={2} className="text-[13px] text-[#8a8a8a]">
          Каталог / Напої / Газовані / {p.name}
        </Block>
        <div className="grid grid-cols-[560px_1fr] gap-12">
          <Block n={3} className="space-y-3">
            <Img className="aspect-square w-full" label="фото товару" />
            <div className="flex gap-3">
              {[0, 1, 2, 3].map((i) => (
                <Img key={i} className={`h-20 w-20 ${i === 0 ? 'outline-2 outline-black' : ''}`} />
              ))}
            </div>
          </Block>
          <div className="flex flex-col gap-7">
            <Block n={4} className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                {p.brand && <div className="text-[13px] font-semibold tracking-wide text-[#555] uppercase">{p.brand}</div>}
                <h1 className="text-[30px] leading-tight font-bold">{p.name}</h1>
              </div>
              <span className="flex gap-2">
                {stage.icons && <Icon g="⇪" name="share" size={40} />}
                <Icon g="♡" name="heart" size={40} />
              </span>
            </Block>
            <Block n={5}>
              <BestPrice p={p} k={c.k} big={40} />
            </Block>
            <Block n={6} className="space-y-5">
              <Packs p={p} c={c} />
              <Flavours c={c} />
            </Block>
            <Block n={7}>
              <Track p={p} k={c.k} />
            </Block>
          </div>
        </div>
        <div className="grid grid-cols-[1fr_440px] gap-12">
          <Block n={8} className="space-y-2">
            <Head icon="store" size={19}>
              Ціни в мережах
            </Head>
            <ChainRows p={p} k={c.k} />
          </Block>
          <Block n={9}>
            <History h={220} />
          </Block>
        </div>
        <Block n={10} className="space-y-3">
          <Title>Схожі товари</Title>
          <div className="grid grid-cols-6 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} p={at(products, i)} />
            ))}
          </div>
        </Block>
      </div>
      <Block n={11}>
        <Footer />
      </Block>
    </Page>
  );
}
