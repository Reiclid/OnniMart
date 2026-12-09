'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { FONT_VARS } from './fonts';
import { customVars, useAccent } from './wheel';

/**
 * Шрифт за ролями (09.12): робочий — уся інформація, ціни, пояснення, інтерфейс; акцентний — лише заголовки,
 * бейджі й візуал. Кандидатів кожної ролі видно окремо, а згори — як обрані два працюють разом.
 */
type Font = { id: string; name: string; note: string; family: string; vars?: string; weight?: number; tracking?: string; italic?: boolean };

const WORK: Font[] = [
  { id: 'inter', name: 'Inter', note: 'зараз на сайті; нейтральний, дуже читабельний', family: 'var(--font-inter)' },
  { id: 'geologica', name: 'Geologica', note: 'з «Етикетки», без гостроти; трохи ширший і тепліший', family: 'var(--f-geologica)', vars: "'SHRP' 0, 'CRSV' 0" },
  { id: 'plex', name: 'IBM Plex Sans', note: 'технічний, з характерними «а», «g»; чіткі цифри', family: 'var(--f-plex-sans)', vars: "'wdth' 100" },
  { id: 'wix', name: 'Wix Madefor Text', note: 'м’який, відкритий; добре в дрібному розмірі', family: 'var(--f-wix)' },
  { id: 'rubik', name: 'Rubik', note: 'злегка заокруглені кути — дружній, але не дитячий', family: 'var(--f-rubik)' },
  { id: 'ubuntu', name: 'Ubuntu Sans', note: 'гуманістичний, живий; вісь ширини для тісних місць', family: 'var(--f-ubuntu)', vars: "'wdth' 100" },
  { id: 'sofia', name: 'Sofia Sans', note: 'вужчий за Inter — більше вміщається в рядок', family: 'var(--f-sofia)' },
  { id: 'commissioner', name: 'Commissioner', note: 'спокійний гротеск з легкою геометрією', family: 'var(--f-commissioner)', vars: "'FLAR' 0, 'VOLM' 0" },
];

const ACCENT: Font[] = [
  { id: 'unbounded', name: 'Unbounded', note: 'широкий, гучний, як вивіска', family: 'var(--f-unbounded)', weight: 700, tracking: '-0.03em' },
  { id: 'science-wide', name: 'Science Gothic, широкий', note: 'креслярські капітелі на найбільшій ширині', family: 'var(--f-science)', vars: "'wdth' 150, 'CTRS' 0", weight: 800 },
  { id: 'science-narrow', name: 'Science Gothic, вузький', note: 'той самий, вузький — як у концепті «креслення»', family: 'var(--f-science)', vars: "'wdth' 60, 'CTRS' 0", weight: 700 },
  { id: 'tektur', name: 'Tektur', note: 'зрізані кути, як у вирубаних наліпок', family: 'var(--f-tektur)', vars: "'wdth' 100", weight: 800 },
  { id: 'geologica-sharp', name: 'Geologica, гостра', note: 'вісь гостроти на максимумі, важка', family: 'var(--f-geologica)', vars: "'SHRP' 100, 'CRSV' 0", weight: 900, tracking: '-0.03em' },
  { id: 'sofia-xc', name: 'Sofia Sans Extra Condensed', note: 'високий і вузький, як цифри цінника в залі', family: 'var(--f-sofia-xc)', weight: 900 },
  { id: 'alumni', name: 'Alumni Sans', note: 'вузький плакатний гротеск', family: 'var(--f-alumni)', weight: 800 },
  { id: 'handjet', name: 'Handjet', note: 'крапкова матриця — табло, чек', family: 'var(--f-handjet)', vars: "'ELSH' 2, 'ELGR' 1", weight: 700 },
  { id: 'climate', name: 'Climate Crisis', note: 'важкий плакатний, вісь «танення» — для акцій', family: 'var(--f-climate)', vars: "'YEAR' 1979" },
  { id: 'podkova', name: 'Podkova', note: 'брускова антиква — тепла, як вивіска крамниці', family: 'var(--f-podkova)', weight: 800 },
  { id: 'yeseva', name: 'Yeseva One', note: 'контрастна антиква — святково, «журнально»', family: 'var(--f-yeseva)' },
  { id: 'cormorant', name: 'Cormorant Garamond', note: 'тонка класична антиква — тихий контраст до гротеску', family: 'var(--f-cormorant)', weight: 700, italic: true },
];

const css = (f: Font, extra?: CSSProperties): CSSProperties => ({
  fontFamily: `${f.family}, system-ui, sans-serif`,
  fontVariationSettings: f.vars,
  fontWeight: f.weight,
  letterSpacing: f.tracking,
  fontStyle: f.italic ? 'italic' : undefined,
  ...extra,
});

const CHAINS: [string, string, boolean][] = [
  ['Сільпо', '31,49', true],
  ['NOVUS', '33,99', false],
  ['METRO', '34,32', false],
];

/** Як працюють разом: екран товару в мініатюрі */
function Together({ w, a }: { w: Font; a: Font }) {
  return (
    <div className="flex gap-6">
      <div className="w-[560px] space-y-4 bg-white p-6 shadow-[0_0_0_1px_#cfcfcf]">
        <div className="flex items-center justify-between bg-[var(--acc)] px-5 py-6 text-[var(--on-acc)]">
          <span className="text-[44px] leading-[0.95]" style={css(a)}>
            Гарячі знижки
          </span>
          <span className="bg-[var(--tint-warm,#c60023)] px-2.5 py-1 text-[22px] text-white" style={css(a)}>
            −12%
          </span>
        </div>
        <div className="text-[26px] leading-tight" style={css(a)}>
          Знайдемо, де дешевше
        </div>
        <div className="flex gap-4" style={css(w)}>
          <div className="grid size-24 shrink-0 place-items-center bg-[#f2f2f2] text-[11px] text-[#9a9a9a]">фото</div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-[15px] leading-snug font-medium">Coca-Cola Zero 0,5 л</div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[30px] leading-none font-bold">31,49 ₴</span>
              <span className="text-[14px] text-[#767676] line-through">35,99</span>
            </div>
            <div className="text-[12px] text-[#767676]">найнижча з 3 мереж · оновлено о 09:40</div>
          </div>
        </div>
        <div style={css(w)}>
          {CHAINS.map(([chain, price, best]) => (
            <div key={chain} className="flex items-baseline justify-between border-b border-[#eee] py-2 last:border-0">
              <span className={`text-[14px] ${best ? 'font-semibold' : ''}`}>{chain}</span>
              <span className={`text-[16px] tabular-nums ${best ? 'font-bold text-[var(--acc-text)]' : 'font-medium'}`}>{price} ₴</span>
            </div>
          ))}
        </div>
      </div>
      <div className="w-[440px] space-y-3 bg-white p-6 shadow-[0_0_0_1px_#cfcfcf]">
        <div className="text-[22px] leading-tight" style={css(a)}>
          Як ми рахуємо ціни
        </div>
        <p className="text-[14px] leading-relaxed text-[#333]" style={css(w)}>
          Ціни беремо з сайтів мереж щодня, без реклами й без підкручених знижок. Якщо мережа давно не оновлювала ціну, ми пишемо, коли бачили її востаннє. Акційну
          ціну показуємо поруч зі звичайною, щоб було видно справжню знижку.
        </p>
        <div className="grid grid-cols-3 gap-px bg-[#e5e5e5] text-center tabular-nums" style={css(w)}>
          {[
            ['14', 'мереж'],
            ['48 210', 'товарів'],
            ['09:40', 'оновлено'],
          ].map(([n, l]) => (
            <div key={l} className="bg-white py-3">
              <div className="text-[20px] font-bold">{n}</div>
              <div className="text-[12px] text-[#767676]">{l}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Tile({ f, on, pick, children }: { f: Font; on: boolean; pick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={pick}
      data-no-pan
      className={`flex flex-col gap-3 bg-white p-5 text-left ${on ? 'outline-2 outline-offset-[-2px] outline-[#111]' : 'hover:bg-[#fafafa]'}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-semibold">{f.name}</span>
        {on && <span className="bg-[#111] px-1.5 text-[11px] font-semibold text-white">обрано</span>}
      </div>
      {children}
      <span className="text-[12px] leading-snug text-[#767676]">{f.note}</span>
    </button>
  );
}

/** Фрейм «Шрифт · ролі»: обрати робочий і акцентний окремо, згори — як вони разом */
export function RolesBoard() {
  const vars = customVars(useAccent());
  const [wid, setW] = useState('inter');
  const [aid, setA] = useState('unbounded');
  const w = WORK.find((f) => f.id === wid) ?? WORK[0];
  const a = ACCENT.find((f) => f.id === aid) ?? ACCENT[0];
  return (
    <div className={`${FONT_VARS} w-[1640px] space-y-8 bg-[#f7f7f5] p-8 font-sans text-[#111]`} style={vars}>
      <div className="flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">Шрифт · ролі</h2>
        <span className="text-[13px] text-[#767676]">робочий — інформація, ціни, пояснення, інтерфейс · акцентний — заголовки, бейджі, візуал · клацніть плитку, щоб обрати</span>
      </div>

      <section className="space-y-3">
        <div className="text-[13px] font-semibold text-[#555]">
          Разом: робочий — {w.name}, акцентний — {a.name}
        </div>
        <Together w={w} a={a} />
      </section>

      <section className="space-y-3">
        <div className="text-[13px] font-semibold text-[#555]">Робочий шрифт — інформація, ціни, пояснення</div>
        <div role="radiogroup" aria-label="Робочий шрифт" className="grid grid-cols-4 gap-px bg-[#e0e0e0] p-px">
          {WORK.map((f) => (
            <Tile key={f.id} f={f} on={f.id === wid} pick={() => setW(f.id)}>
              <div className="space-y-2" style={css(f)}>
                <div className="flex items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-[15px] font-medium">Coca-Cola Zero 0,5 л</span>
                  <span className="text-[22px] font-bold">31,49 ₴</span>
                </div>
                <p className="text-[13px] leading-relaxed text-[#333]">Ціни беремо з сайтів мереж щодня. Якщо ціну давно не оновлювали — пишемо, коли бачили її востаннє.</p>
                <div className="flex justify-between text-[13px] tabular-nums">
                  <span>NOVUS</span>
                  <span className="font-medium">33,99 ₴</span>
                </div>
                <div className="text-[13px] text-[#555] tabular-nums">0123456789 · ґ є і ї й ’</div>
              </div>
            </Tile>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="text-[13px] font-semibold text-[#555]">Акцентний шрифт — заголовки, бейджі, візуал</div>
        <div role="radiogroup" aria-label="Акцентний шрифт" className="grid grid-cols-4 gap-px bg-[#e0e0e0] p-px">
          {ACCENT.map((f) => (
            <Tile key={f.id} f={f} on={f.id === aid} pick={() => setA(f.id)}>
              <div className="flex items-end justify-between gap-3">
                <span className="text-[38px] leading-[0.95]" style={css(f)}>
                  Гарячі
                  <br />
                  знижки
                </span>
                <span className="bg-[var(--tint-warm,#c60023)] px-2 py-0.5 text-[20px] text-white" style={css(f)}>
                  −12%
                </span>
              </div>
              <span className="text-[20px] leading-tight" style={css(f)}>
                Їжа · Ґатунок · OnniMart
              </span>
            </Tile>
          ))}
        </div>
      </section>
    </div>
  );
}
