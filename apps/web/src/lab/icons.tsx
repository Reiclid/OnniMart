import type { ReactNode } from 'react';

/**
 * Іконки застосунку: сітка 24 px, лінія 1,75 з прямими кінцями й кутами (як прямокутні кнопки, без
 * округлостей), колір — від тексту (`currentColor`). Малюнки наші, не з бібліотек.
 */
const ICONS = {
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

export type IconName = keyof typeof ICONS;

export function Glyph({ name, size = 24, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={`shrink-0 ${className}`}
      aria-hidden
    >
      {ICONS[name].d}
    </svg>
  );
}

/** Фрейм із набором: кожна іконка в трьох розмірах, назва й де вживається */
export function IconSet() {
  const names = Object.keys(ICONS) as IconName[];
  return (
    <div className="w-[1080px] bg-white p-8 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]">
      <div className="mb-6 flex items-baseline justify-between">
        <h2 className="text-[22px] font-bold">Іконки · {names.length}</h2>
        <span className="text-[13px] text-[#767676]">сітка 24 · лінія 1,75 · прямі кінці · колір від тексту · 16 / 20 / 24 px</span>
      </div>
      <div className="grid grid-cols-4 gap-px bg-[#e5e5e5]">
        {names.map((n) => (
          <div key={n} className="flex items-center gap-4 bg-white p-4">
            <div className="flex items-end gap-3 text-[#111]">
              <Glyph name={n} size={16} />
              <Glyph name={n} size={20} />
              <Glyph name={n} size={24} />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold">{ICONS[n].label}</div>
              <div className="truncate text-[12px] text-[#767676]">{ICONS[n].use}</div>
              <div className="font-mono text-[11px] text-[#9a9a9a]">{n}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
