import type { ReactNode } from 'react';
import type { LabProduct } from './card';

/**
 * Каркаси сторінок (wireframes): лише чорний, білий і сірі. Мета — розмітка: які блоки, у якому
 * порядку, якого розміру й ваги. Без кольору, шрифтових рішень і декору — їх додамо, коли
 * структура влаштує. Кожен блок має номер; пояснення — у легенді праворуч від сторінки.
 */

const fmt = (v: number, currency: string) => `${v.toFixed(2).replace('.', ',')} ${currency === 'EUR' ? '€' : '₴'}`;

/** Місце під фото: сіра плашка з діагоналями */
function Img({ className = '', label }: { className?: string; label?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#ececec] ${className}`}>
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
        <path d="M0 0L100 100M100 0L0 100" stroke="#cfcfcf" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
      </svg>
      {label && <span className="absolute inset-x-0 bottom-2 text-center text-[11px] text-[#8a8a8a]">{label}</span>}
    </div>
  );
}

/** Номер блоку для легенди */
function Mark({ n }: { n: number }) {
  return <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black text-[11px] font-bold text-white tabular-nums">{n}</span>;
}

/** Блок сторінки з номером: тонка пунктирна рамка показує його межі */
function Block({ n, children, className = '' }: { n: number; children: ReactNode; className?: string }) {
  return (
    <div className={`relative outline-1 -outline-offset-1 outline-[#b8b8b8] outline-dashed ${className}`}>
      <span className="absolute -top-2.5 -left-2.5 z-10">
        <Mark n={n} />
      </span>
      {children}
    </div>
  );
}

function Title({ children, action }: { children: ReactNode; action?: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="text-[19px] font-bold text-[#111]">{children}</h2>
      {action && <span className="text-[13px] font-semibold text-[#111] underline underline-offset-4">{action}</span>}
    </div>
  );
}

function Chip({ children, active, sub }: { children: ReactNode; active?: boolean; sub?: string }) {
  return (
    <span className={`flex shrink-0 flex-col items-center justify-center border px-3 py-1.5 text-[13px] ${active ? 'border-black bg-black text-white' : 'border-[#cfcfcf] bg-white text-[#333]'}`}>
      <span className="font-medium whitespace-nowrap">{children}</span>
      {sub && <span className={`text-[11px] tabular-nums ${active ? 'text-[#cfcfcf]' : 'text-[#8a8a8a]'}`}>{sub}</span>}
    </span>
  );
}

function Btn({ children, primary, wide }: { children: ReactNode; primary?: boolean; wide?: boolean }) {
  return (
    <span className={`flex h-11 items-center justify-center px-5 text-[14px] font-semibold ${wide ? 'w-full' : ''} ${primary ? 'bg-black text-white' : 'border border-black text-black'}`}>
      {children}
    </span>
  );
}

/** Іконка-заглушка: квадрат із підписом-символом */
function Icon({ g, size = 24 }: { g: string; size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center border border-[#9a9a9a] text-[11px] text-[#6b6b6b]" style={{ width: size, height: size }}>
      {g}
    </span>
  );
}

/** Картка товару в каркасі */
function Card({ p, discount }: { p: LabProduct; discount?: boolean }) {
  const sale = p.oldPrice !== null && p.oldPrice > p.price;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <Img className="aspect-square w-full" />
        {discount && sale && (
          <span className="absolute top-2 left-2 bg-black px-1.5 py-0.5 text-[12px] font-bold text-white tabular-nums">−{Math.round((1 - p.price / p.oldPrice!) * 100)}%</span>
        )}
        <span className="absolute top-2 right-2">
          <Icon g="♡" size={26} />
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

/** Сторінка + легенда праворуч */
function Page({ width, legend, children }: { width: number; legend: string[]; children: ReactNode }) {
  return (
    <div className="flex items-start gap-8">
      <div className="bg-white font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" style={{ width }}>
        {children}
      </div>
      <ol className="w-64 space-y-2.5 bg-white p-4 text-[13px] leading-snug text-[#333] shadow-[0_0_0_1px_#cfcfcf]">
        {legend.map((t, i) => (
          <li key={i} className="flex gap-2">
            <Mark n={i + 1} />
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const CATEGORIES = ['Усе', 'Молочне', 'Напої', 'Солодощі', 'Бакалія', 'Фрукти й овочі', 'Мʼясо', 'Побут'];

function TabBar() {
  return (
    <div className="grid grid-cols-4 border-t border-[#cfcfcf] bg-white">
      {['Головна', 'Каталог', 'Сповіщення', 'Профіль'].map((t, i) => (
        <span key={t} className={`flex flex-col items-center gap-1 py-2 text-[11px] ${i === 0 ? 'font-semibold text-black' : 'text-[#8a8a8a]'}`}>
          <span className={`h-5 w-5 ${i === 0 ? 'bg-black' : 'border border-[#9a9a9a]'}`} />
          {t}
        </span>
      ))}
    </div>
  );
}

function DesktopHeader() {
  return (
    <div className="flex h-16 items-center gap-6 border-b border-[#cfcfcf] px-8">
      <span className="text-[19px] font-bold">OnniMart</span>
      <div className="flex h-10 max-w-[560px] flex-1 items-center gap-2 border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">
        <Icon g="⌕" size={18} />
        <span className="flex-1">Пошук товару, бренду або штрихкоду</span>
        <Icon g="▥" size={22} />
      </div>
      <span className="ml-auto flex items-center gap-1 border border-[#cfcfcf] px-2.5 py-1.5 text-[13px]">UA · ₴ ▾</span>
      <Icon g="◎" size={28} />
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

export function HomeMobile({ products }: { products: LabProduct[] }) {
  const deals = products.filter((p) => p.oldPrice !== null && p.oldPrice > p.price);
  const hot = deals.length >= 3 ? deals : products;
  return (
    <Page
      width={390}
      legend={[
        'Шапка: логотип, країна й валюта (UA · ₴), сповіщення.',
        'Пошук — головна дія; праворуч сканер штрихкоду.',
        'Категорії: стрічка, гортається вбік.',
        'Довіра: скільки мереж і коли оновлено.',
        'Гарячі знижки: стрічка вбік, на картці — відсоток знижки.',
        'Найвигідніше в кількох мережах: дві колонки, нескінченна стрічка.',
        'Переглянуте: компактні рядки, щоб повернутися до товару.',
        'Таб-бар: чотири розділи.',
      ]}
    >
      <div className="flex flex-col gap-6 px-4 pt-4 pb-6">
        <Block n={1} className="flex items-center justify-between py-1">
          <span className="text-[19px] font-bold">OnniMart</span>
          <span className="flex items-center gap-2">
            <span className="border border-[#cfcfcf] px-2 py-1 text-[12px]">UA · ₴ ▾</span>
            <Icon g="◎" size={30} />
          </span>
        </Block>
        <Block n={2} className="flex gap-2">
          <div className="flex h-11 flex-1 items-center gap-2 border border-[#9a9a9a] px-3 text-[14px] text-[#8a8a8a]">
            <Icon g="⌕" size={18} />
            Пошук товару або бренду
          </div>
          <span className="flex h-11 w-11 items-center justify-center bg-black text-[13px] text-white">▥</span>
        </Block>
        <Block n={3} className="-mx-4 flex gap-2 overflow-hidden px-4 py-0.5">
          {CATEGORIES.map((c, i) => (
            <Chip key={c} active={i === 0}>
              {c}
            </Chip>
          ))}
        </Block>
        <Block n={4} className="flex items-center gap-2 bg-[#f5f5f5] px-3 py-2.5 text-[12px] text-[#555]">
          <span className="h-2 w-2 bg-black" />
          Ціни 14 мереж · оновлено сьогодні о 08:40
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
        <Block n={6} className="space-y-3">
          <Title>Найвигідніше в кількох мережах</Title>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            {[3, 4, 5, 6].map((i) => (
              <Card key={i} p={at(products, i)} />
            ))}
          </div>
        </Block>
        <Block n={7} className="space-y-2">
          <Title action="Усі">Ви переглядали</Title>
          {[7, 8].map((i) => {
            const p = at(products, i);
            return (
              <div key={i} className="flex items-center gap-3 border-b border-[#e5e5e5] py-2">
                <Img className="h-12 w-12" />
                <span className="line-clamp-1 flex-1 text-[13px]">{p.name}</span>
                <span className="text-[14px] font-bold tabular-nums">{fmt(p.price, p.currency)}</span>
              </div>
            );
          })}
        </Block>
      </div>
      <Block n={8}>
        <TabBar />
      </Block>
    </Page>
  );
}

export function HomeDesktop({ products }: { products: LabProduct[] }) {
  const deals = products.filter((p) => p.oldPrice !== null && p.oldPrice > p.price);
  const hot = deals.length >= 6 ? deals : products;
  return (
    <Page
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
        <Block n={3} className="flex items-center gap-2 bg-[#f5f5f5] px-4 py-3 text-[13px] text-[#555]">
          <span className="h-2 w-2 bg-black" />
          Ціни 14 мереж України й Німеччини · оновлено сьогодні о 08:40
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

const UA_CHAINS = ['АТБ', 'Сільпо', 'Novus', 'Auchan', 'Varus', 'Metro', 'Фора', 'МегаМаркет'];
const DE_CHAINS = ['Lidl', 'Kaufland', 'PENNY', 'ALDI', 'Globus', 'Norma'];

/** Ціни мереж: мінімальна — справжня, решта — ілюстративні */
function offers(p: LabProduct) {
  const names = (p.currency === 'EUR' ? DE_CHAINS : UA_CHAINS).filter((c) => c !== p.chain);
  const n = Math.max(3, Math.min(p.chains, 6));
  return [{ chain: p.chain, price: p.price, old: p.oldPrice }, ...names.slice(0, n - 1).map((chain, i) => ({ chain, price: p.price * (1.04 + i * 0.05), old: i === 1 ? p.price * 1.3 : null }))];
}

function BestPrice({ p, big = 32 }: { p: LabProduct; big?: number }) {
  const list = offers(p), max = list[list.length - 1].price;
  return (
    <div className="space-y-1">
      <div className="text-[12px] font-semibold tracking-wide text-[#767676] uppercase">Найнижча ціна зараз</div>
      <div className="flex items-baseline gap-3">
        <span className="font-bold tabular-nums" style={{ fontSize: big }}>
          {fmt(p.price, p.currency)}
        </span>
        <span className="text-[14px] text-[#555]">у {p.chain}</span>
      </div>
      <div className="text-[13px] text-[#555] tabular-nums">
        ще в {list.length - 1} мережах — до {fmt(max, p.currency)}
      </div>
    </div>
  );
}

function Packs() {
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-semibold text-[#555]">Фасування</div>
      <div className="flex flex-wrap gap-2">
        <Chip sub="94,0 ₴/л">0,33 л</Chip>
        <Chip active sub="62,98 ₴/л">
          0,5 л
        </Chip>
        <Chip sub="48,9 ₴/л">1 л</Chip>
        <Chip sub="39,9 ₴/л · вигідно">1,75 л</Chip>
      </div>
    </div>
  );
}

function Flavours() {
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-semibold text-[#555]">Смак</div>
      <div className="flex flex-wrap gap-2">
        <Chip>Original</Chip>
        <Chip active>Zero</Chip>
        <Chip>Cherry</Chip>
        <Chip>Vanilla</Chip>
      </div>
    </div>
  );
}

function ChainRows({ p }: { p: LabProduct }) {
  return (
    <div>
      {offers(p).map((o, i) => (
        <div key={o.chain} className={`flex items-center gap-3 border-b border-[#e5e5e5] px-2 py-3 ${i === 0 ? 'bg-[#f5f5f5]' : ''}`}>
          <Img className="h-9 w-9" />
          <div className="flex-1">
            <div className="text-[14px] font-semibold">{o.chain}</div>
            <div className="text-[12px] text-[#8a8a8a]">{i === 0 ? 'найдешевше · ' : ''}оновлено сьогодні</div>
          </div>
          {o.old && <span className="border border-black px-1 text-[11px] font-bold tabular-nums">−{Math.round((1 - o.price / o.old) * 100)}%</span>}
          <div className="text-right">
            <div className="text-[15px] font-bold tabular-nums">{fmt(o.price, p.currency)}</div>
            {o.old && <div className="text-[11px] text-[#8a8a8a] line-through tabular-nums">{fmt(o.old, p.currency)}</div>}
          </div>
          <span className="text-[#9a9a9a]">›</span>
        </div>
      ))}
    </div>
  );
}

function History({ h = 150 }: { h?: number }) {
  const W = 340, line = (k: number, s: number) =>
    Array.from({ length: 31 }, (_, i) => `${i ? 'L' : 'M'}${((i / 30) * W).toFixed(1)} ${(h * (0.3 + k * 0.18) + Math.sin(i * s) * 8 + (i > 20 && k === 0 ? 18 : 0)).toFixed(1)}`).join('');
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-[16px] font-bold">Історія ціни</div>
        <div className="flex border border-[#cfcfcf] text-[12px]">
          {['30 днів', '90 днів', 'Рік'].map((t, i) => (
            <span key={t} className={`px-2.5 py-1 ${i === 0 ? 'bg-black text-white' : 'text-[#555]'}`}>
              {t}
            </span>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${h}`} className="w-full" style={{ height: h }} preserveAspectRatio="none" aria-hidden>
        {[0.25, 0.5, 0.75].map((f) => (
          <path key={f} d={`M0 ${h * f}H${W}`} stroke="#e5e5e5" />
        ))}
        <path d={line(2, 0.4)} fill="none" stroke="#cfcfcf" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <path d={line(1, 0.7)} fill="none" stroke="#9a9a9a" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <path d={line(0, 0.5)} fill="none" stroke="#111" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex gap-4 text-[12px] text-[#555]">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-black" />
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

function Track() {
  return (
    <div className="space-y-3 border border-[#9a9a9a] p-4">
      <div className="text-[16px] font-bold">Стежити за ціною</div>
      <div className="space-y-2 text-[14px]">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border-[5px] border-black" />
          Будь-яка знижка
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border border-[#9a9a9a]" />
          Нижче за
          <span className="w-24 border border-[#9a9a9a] px-2 py-1 text-[#8a8a8a]">28,00 ₴</span>
        </div>
      </div>
      <Btn primary wide>
        Стежити
      </Btn>
    </div>
  );
}

export function ProductMobile({ products }: { products: LabProduct[] }) {
  const p = products[0];
  return (
    <Page
      width={390}
      legend={[
        'Фото на всю ширину; поверх — назад і в обране. Крапки — кілька фото.',
        'Шлях у каталозі, бренд, назва.',
        'Головне: найнижча ціна, де саме, діапазон і ціна за літр.',
        'Фасування з ціною за одиницю; найвигідніше позначено.',
        'Смаки того самого товару.',
        'Ціни в усіх мережах: найдешевша зверху, знижки видно.',
        'Історія ціни: найдешевша мережа — товстою лінією.',
        'Стежити за ціною: будь-яка знижка або поріг.',
        'Схожі товари: дві колонки.',
        'Таб-бар.',
      ]}
    >
      <Block n={1} className="relative">
        <Img className="aspect-square w-full" label="фото товару" />
        <span className="absolute top-3 left-3">
          <Icon g="‹" size={36} />
        </span>
        <span className="absolute top-3 right-3">
          <Icon g="♡" size={36} />
        </span>
        <span className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === 0 ? 'bg-black' : 'bg-[#bdbdbd]'}`} />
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
          <BestPrice p={p} />
        </Block>
        <Block n={4}>
          <Packs />
        </Block>
        <Block n={5}>
          <Flavours />
        </Block>
        <Block n={6} className="space-y-2">
          <div className="text-[16px] font-bold">Ціни в мережах</div>
          <ChainRows p={p} />
        </Block>
        <Block n={7}>
          <History />
        </Block>
        <Block n={8}>
          <Track />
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

export function ProductDesktop({ products }: { products: LabProduct[] }) {
  const p = products[0];
  return (
    <Page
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
              <Icon g="♡" size={40} />
            </Block>
            <Block n={5}>
              <BestPrice p={p} big={40} />
            </Block>
            <Block n={6} className="space-y-5">
              <Packs />
              <Flavours />
            </Block>
            <Block n={7}>
              <Track />
            </Block>
          </div>
        </div>
        <div className="grid grid-cols-[1fr_440px] gap-12">
          <Block n={8} className="space-y-2">
            <div className="text-[19px] font-bold">Ціни в мережах</div>
            <ChainRows p={p} />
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
