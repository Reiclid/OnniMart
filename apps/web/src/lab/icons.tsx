import type { ReactNode } from 'react';
import { Glyph as AppGlyph, GLYPHS, svgProps, type IconName as AppIconName } from '@/components/Glyph';
import { customVars, useAccent } from './wheel';

// Набір 2 — уже в застосунку (components/Glyph.tsx); тут лишаються набір 1 і фрейми з наборами
export { plusCheck, type Line } from '@/components/Glyph';

/** Набір 1 — лишається як попередня версія на полотні */
const ICONS_V1 = {
  search: { label: 'Пошук', use: 'Поле пошуку, шапка', d: <path d="M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15 15l5 5" /> },
  scan: { label: 'Сканер штрихкоду', use: 'Біля пошуку', d: <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 8v8M10 8v8M12.5 8v8M15 8v8M17 8v8" /> },
  bell: { label: 'Сповіщення', use: 'Шапка, таб-бар, «Стежити»', d: <path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15L6 17ZM10 21.5h4" /> },
  heart: { label: 'В обране', use: 'Картка, сторінка товару', d: <path d="M12 20 4.5 12.5a4.2 4.2 0 0 1 6-6L12 8l1.5-1.5a4.2 4.2 0 0 1 6 6L12 20Z" /> },
  heartOn: { label: 'В обраному', use: 'Те саме, вибрано', d: <path d="M12 20 4.5 12.5a4.2 4.2 0 0 1 6-6L12 8l1.5-1.5a4.2 4.2 0 0 1 6 6L12 20Z" fill="currentColor" /> },
  home: { label: 'Головна', use: 'Таб-бар', d: <path d="M3.5 11 12 4l8.5 7M6 9v11h12V9M10 20v-5h4v5" /> },
  catalog: { label: 'Каталог', use: 'Таб-бар', d: <path d="M4 4h7v7H4V4ZM13 4h7v7h-7V4ZM4 13h7v7H4v-7ZM13 13h7v7h-7v-7Z" /> },
  user: { label: 'Профіль', use: 'Таб-бар, вхід', d: <path d="M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0" /> },
  back: { label: 'Назад', use: 'Шапка сторінки', d: <path d="M15 5l-7 7 7 7" /> },
  next: { label: 'Далі', use: 'Рядки списків, «Усі»', d: <path d="M9 5l7 7-7 7" /> },
  down: { label: 'Розгорнути', use: 'Вибір країни, меню', d: <path d="M5 9l7 7 7-7" /> },
  close: { label: 'Закрити', use: 'Діалоги, очистити пошук', d: <path d="M6 6l12 12M18 6 6 18" /> },
  menu: { label: 'Меню', use: 'Адмінка, вузький десктоп', d: <path d="M4 7h16M4 12h16M4 17h16" /> },
  filter: { label: 'Фільтри', use: 'Каталог, пошук', d: <path d="M4 6h16M7 12h10M10 18h4" /> },
  sort: { label: 'Сортування', use: 'Каталог, пошук', d: <path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" /> },
  share: { label: 'Поділитися', use: 'Сторінка товару', d: <path d="M12 3v12M7 8l5-5 5 5M5 13v8h14v-8" /> },
  tag: { label: 'Знижка', use: 'Бейдж знижки, «Гарячі знижки»', d: <path d="M3 3h8.5l9.5 9.5-8.5 8.5L3 11.5V3ZM8 7v2" /> },
  store: { label: 'Мережа', use: 'Ціни в мережах, «у Ашан»', d: <path d="M3 9l2-5h14l2 5H3ZM5 9v11h14V9M10 20v-6h4v6" /> },
  pin: { label: 'Магазини поруч', use: 'Мапа магазинів (заплановано)', d: <path d="M12 21s-7-6.5-7-11.5a7 7 0 0 1 14 0C19 14.5 12 21 12 21ZM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" /> },
  chart: { label: 'Історія ціни', use: 'Сторінка товару', d: <path d="M3 3v18h18M7 15l4-4 3 3 6-6" /> },
  drop: { label: 'Ціна впала', use: 'Сповіщення, рядки мереж', d: <path d="M4 7l6 6 4-4 6 6M20 10v5h-5" /> },
  rise: { label: 'Ціна зросла', use: 'Сповіщення, рядки мереж', d: <path d="M4 17l6-6 4 4 6-6M20 14V9h-5" /> },
  globe: { label: 'Країна й валюта', use: 'Шапка (UA · ₴)', d: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /> },
  clock: { label: 'Оновлено', use: 'Рядок довіри, мережі', d: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.5 3.5" /> },
  check: { label: 'Готово', use: 'Вибір, «Ви стежите»', d: <path d="M5 12.5 9.5 17 19 7" /> },
  plus: { label: 'Додати', use: 'Кількість, порівняння', d: <path d="M12 5v14M5 12h14" /> },
  minus: { label: 'Прибрати', use: 'Кількість', d: <path d="M5 12h14" /> },
  info: { label: 'Пояснення', use: '«Як ми рахуємо ціни»', d: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7v1.5" /> },
  alert: { label: 'Увага', use: 'Помилки, застарілі ціни', d: <path d="M12 3.5 21.5 20h-19L12 3.5ZM12 10v5M12 16.5V18" /> },
  trash: { label: 'Видалити', use: 'Обране, сповіщення', d: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /> },
  sliders: { label: 'Налаштування', use: 'Профіль', d: <path d="M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4" /> },
  logout: { label: 'Вийти', use: 'Профіль', d: <path d="M10 4H4v16h6M14 8l4 4-4 4M18 12H9" /> },
  external: { label: 'На сайт мережі', use: 'Рядок мережі', d: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" /> },
} satisfies Record<string, { label: string; use: string; d: ReactNode }>;

export type IconName = AppIconName | keyof typeof ICONS_V1;

/** Іконка лабораторії: v — набір (1 — перший, 2 — той, що в застосунку) */
export function Glyph({ name, size = 24, className = '', v = 2, live, idle }: { name: IconName; size?: number; className?: string; v?: 1 | 2; live?: boolean; idle?: boolean }) {
  if (v === 2 && name in GLYPHS) return <AppGlyph name={name as AppIconName} size={size} className={className} live={live} idle={idle} />;
  const old = ICONS_V1[name as keyof typeof ICONS_V1] ?? ICONS_V1.search;
  return <svg {...svgProps(size, className)}>{old.d}</svg>;
}

const IDLE = new Set((Object.keys(GLYPHS) as AppIconName[]).filter((n) => {
  const d = GLYPHS[n];
  return d.g?.idle || d.parts.some((p) => p.idle);
}));

/** Фрейм із набором: кожна іконка в трьох розмірах, назва й де вживається. У наборі 2 — тисніть і затискайте. */
export function IconSet({ v = 2 }: { v?: 1 | 2 }) {
  const names = (v === 1 ? Object.keys(ICONS_V1) : Object.keys(GLYPHS)) as IconName[];
  const info = (n: IconName) => (v === 1 ? ICONS_V1[n as keyof typeof ICONS_V1] : GLYPHS[n as AppIconName]);
  // Набір 2 — з акцентними вкрапленнями з кола «Палітра 3»
  const accent = customVars(useAccent());
  return (
    <div className="w-[1080px] bg-white p-8 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]" style={v === 2 ? accent : undefined}>
      <div className="mb-6 flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">
          Іконки · набір {v} · {names.length}
        </h2>
        <span className="text-right text-[13px] text-[#767676]">
          {v === 1
            ? 'сітка 24 · лінія 1,75 · прямі кінці · 16 / 20 / 24 px'
            : 'частини не торкаються · натисніть — відгук, затисніть — довга дія · «у спокої» — рухаються й без дотику'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-px bg-[#e5e5e5]">
        {names.map((n) => {
          const body = (
            <>
              <div className="flex items-end gap-3 text-[#111]">
                <Glyph name={n} v={v} size={16} live={v === 2} />
                <Glyph name={n} v={v} size={20} live={v === 2} />
                <Glyph name={n} v={v} size={24} live={v === 2} idle={v === 2 && IDLE.has(n as AppIconName)} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[14px] font-semibold">
                  {info(n).label}
                  {v === 2 && IDLE.has(n as AppIconName) && <span className="border border-[#9a9a9a] px-1 text-[10px] leading-[14px] font-semibold text-[#555]">у спокої</span>}
                </div>
                <div className="truncate text-[12px] text-[#767676]">{info(n).use}</div>
                <div className="font-mono text-[11px] text-[#9a9a9a]">{n}</div>
              </div>
            </>
          );
          return v === 1 ? (
            <div key={n} className="flex items-center gap-4 bg-white p-4">
              {body}
            </div>
          ) : (
            <button key={n} type="button" className="flex items-center gap-4 bg-white p-4 text-left select-none hover:bg-[#f5f5f5] active:bg-[#ececec]">
              {body}
            </button>
          );
        })}
      </div>
    </div>
  );
}
