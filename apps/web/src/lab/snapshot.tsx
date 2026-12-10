/** Зріз рішень 10.12: що обрано, куди клікнути, щоб побачити, і де це в застосунку */
const ROWS: [area: string, choice: string, frame: string, code: string][] = [
  ['Шрифт', 'Medeo: Sans 400 для тексту, Sans 800 дисплейний для заголовків; ціни жирні', 'medeo', 'app/layout.tsx, globals.css'],
  ['Колір', 'Кобальт #0a4bff на білому; червоний, зелений і жовтий — лише плями', 'wheel', 'design/tokens.ts'],
  ['Форма', 'Прямі кути, тонкі лінії, без тіней і пігулок', 'wf-product-mobile-7', 'design/tokens.ts'],
  ['Іконки', 'Набір 2: живі, з плямами кольору', 'icons-2', 'components/Glyph.tsx'],
  ['Таб-бар', 'Т1 «стрибок»', 'tabs-3', 'components/Nav.tsx'],
  ['Перехід між вкладками', '4а тунель + різкість; запасний — 4в', 'tabs-4', 'components/TabDepth.tsx'],
  ['Перемикач, галочка, радіо', 'S3 «гумовий», C2 «штамп», R3 «крапля»', 'controls-2', 'Switch.tsx, ChoiceRow.tsx'],
  ['Країна й валюта', 'Список C «виростає з кнопки»', 'menus', 'components/GrowSelect.tsx'],
  ['Пошук', 'B «на весь екран»', 'menus', 'components/SearchField.tsx'],
  ['Категорії', 'E3: нескінченна стрічка з розмитими краями', 'menus', 'components/CategoryStrip.tsx'],
  ['Фасування, смак, період', 'Лінза, що тягнеться до вибраного', 'wf-product-mobile-2', 'components/LensLinks.tsx'],
  ['Поріг ціни', 'Барабани', 'wf-product-mobile-2', 'TrackPrice.tsx, Reel.tsx'],
  ['3D', 'Сцени 1, 3, 4, 5, 6, 8: оновлення цін, порожні сторінки, 404', 'shapes', 'components/scenes.tsx'],
  ['Каталог', 'Дві колонки; «Щільний каталог» — у налаштуваннях', 'pages', 'ProductGrid.tsx'],
];

export function SnapshotBoard() {
  return (
    <div className="w-[1500px] bg-white p-10 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]">
      <h2 className="text-[28px] font-bold">Зріз 10.12.2026 — що обрали</h2>
      <p className="mt-1 text-[15px] text-[#555]">Усе з таблиці вже в застосунку. Рядок веде до фрейму, де це обирали. Ще не перенесено: серце на картці й «Поділитися».</p>
      <div className="mt-6 border-t border-[#cfcfcf]">
        {ROWS.map(([area, choice, frame, code]) => (
          <a key={area} href={`#${frame}`} data-no-pan className="grid grid-cols-[280px_1fr_320px] items-baseline gap-6 border-b border-[#e5e5e5] py-3.5 hover:bg-[#f5f7fa]">
            <span className="text-[17px] font-semibold">{area}</span>
            <span className="text-[17px]">{choice}</span>
            <span className="font-mono text-[13px] text-[#767676]">{code}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
