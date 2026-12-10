'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { FONT_VARS } from './fonts';
import { customVars, useAccent } from './wheel';

/**
 * Пари шрифтів: перший — з характером (заголовки, ціни, підписи капітелями), другий — спокійний для тексту.
 * Усі кандидати мають українську кирилицю й OFL; варіативні осі (ширина, гострота, «родзинка») дають
 * власні варіації без нового шрифту.
 */
type Face = { family: string; vars?: string; weight?: number; tracking?: string };
export type Pair = {
  id: string;
  name: string;
  idea: string;
  /** заголовки, знак, підписи капітелями */
  display: Face;
  /** ціни: часто той самий шрифт з іншими осями або моноширинний */
  price: Face;
  /** основний текст і інтерфейс */
  text: Face;
  fonts: string;
};

export const PAIRS: Pair[] = [
  {
    id: 'draft',
    name: 'Креслення',
    idea: 'Вузькі креслярські капітелі з концепту, що сподобались, — для заголовків і цін; Inter лишається для тексту.',
    display: { family: 'var(--f-science)', vars: "'wdth' 72, 'CTRS' 0", weight: 600, tracking: '0.01em' },
    price: { family: 'var(--f-science)', vars: "'wdth' 82, 'CTRS' 0", weight: 700 },
    text: { family: 'var(--font-inter)' },
    fonts: 'Science Gothic + Inter',
  },
  {
    id: 'tag',
    name: 'Етикетка',
    idea: 'Гостро зрізані кути (вісь гостроти) у заголовках, ціни — моноширинні, як надруковані на ціннику.',
    display: { family: 'var(--f-geologica)', vars: "'SHRP' 100, 'CRSV' 0", weight: 700, tracking: '-0.01em' },
    price: { family: 'var(--f-jetbrains)', weight: 700, tracking: '-0.03em' },
    text: { family: 'var(--f-geologica)', vars: "'SHRP' 0, 'CRSV' 0" },
    fonts: 'Geologica + JetBrains Mono',
  },
  {
    id: 'flex',
    name: 'Гнучкий',
    idea: 'Один шрифт з «родзинкою»: у заголовках вісь FLAR додає розширення на кінцях штрихів, у тексті її нема. Ціни — моноширинні з віссю ширини.',
    display: { family: 'var(--f-commissioner)', vars: "'FLAR' 100, 'VOLM' 60", weight: 700, tracking: '-0.01em' },
    price: { family: 'var(--f-martian)', vars: "'wdth' 87.5", weight: 600, tracking: '-0.04em' },
    text: { family: 'var(--f-commissioner)', vars: "'FLAR' 0, 'VOLM' 0" },
    fonts: 'Commissioner + Martian Mono',
  },
  {
    id: 'wide',
    name: 'Широкий',
    idea: 'Широкий гротеск для заголовків і цін — гучно, як вивіска; текст — щільний Inter Tight. Ризик: такий шрифт уже часто бачать в українських брендах.',
    display: { family: 'var(--f-unbounded)', weight: 600, tracking: '-0.02em' },
    price: { family: 'var(--f-unbounded)', weight: 700, tracking: '-0.04em' },
    text: { family: 'var(--f-inter-tight)' },
    fonts: 'Unbounded + Inter Tight',
  },
];

const face = (f: Face, extra?: CSSProperties): CSSProperties => ({
  fontFamily: `${f.family}, system-ui, sans-serif`,
  fontVariationSettings: f.vars,
  fontWeight: f.weight,
  letterSpacing: f.tracking,
  ...extra,
});

const CHAINS: [string, string, boolean][] = [
  ['Сільпо', '31,49', true],
  ['NOVUS', '33,99', false],
  ['METRO', '34,32', false],
];

/** Зразок пари: ті самі тексти, що на вітрині */
function Specimen({ p }: { p: Pair }) {
  return (
    <div className="flex w-[500px] flex-col gap-5 bg-white p-6 shadow-[0_0_0_1px_#cfcfcf]">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[20px] font-bold">{p.name}</span>
        <span className="font-mono text-[11px] text-[#767676]">{p.fonts}</span>
      </div>
      <p className="text-[12px] leading-snug text-[#555]">{p.idea}</p>
      <div className="space-y-3 border-t border-[#e5e5e5] pt-5">
        <div className="text-[11px] uppercase" style={face(p.display, { letterSpacing: '0.14em', color: 'var(--acc-text)' })}>
          Ціни сьогодні · 14 мереж
        </div>
        <div className="text-[40px] leading-[1.02]" style={face(p.display)}>
          Знайдемо, де дешевше
        </div>
        <p className="text-[15px] leading-relaxed text-[#333]" style={face(p.text)}>
          Щодня порівнюємо ціни мереж України й Німеччини. Ціни — з сайтів мереж, без реклами й без підкручених знижок.
        </p>
      </div>
      <div className="flex gap-4 border-t border-[#e5e5e5] pt-5">
        <div className="grid size-24 shrink-0 place-items-center bg-[#f2f2f2] text-[11px] text-[#9a9a9a]">фото</div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="text-[15px] leading-snug font-medium" style={face(p.text)}>
            Coca-Cola Zero 0,5 л
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[38px] leading-none tabular-nums" style={face(p.price)}>
              31,49 ₴
            </span>
            <span className="text-[14px] text-[#767676] tabular-nums line-through" style={face(p.text)}>
              35,99
            </span>
            <span className="bg-[var(--tint-warm,#c60023)] px-1.5 py-0.5 text-[12px] text-white" style={face(p.price, { fontSize: 12 })}>
              −12%
            </span>
          </div>
          <div className="text-[12px] text-[#767676]" style={face(p.text)}>
            найнижча з 3 мереж · оновлено о 09:40
          </div>
        </div>
      </div>
      <div className="border-t border-[#e5e5e5] pt-3">
        {CHAINS.map(([chain, price, best]) => (
          <div key={chain} className="flex items-baseline justify-between border-b border-[#eee] py-2 last:border-0">
            <span className="text-[14px]" style={face(p.text, { fontWeight: best ? 600 : 400 })}>
              {chain}
            </span>
            <span className="text-[17px] tabular-nums" style={face(p.price, { color: best ? 'var(--acc-text)' : undefined })}>
              {price} ₴
            </span>
          </div>
        ))}
      </div>
      <div className="space-y-1 border-t border-[#e5e5e5] pt-4 text-[#333]">
        <div className="text-[18px] leading-snug" style={face(p.display)}>
          АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ
        </div>
        <div className="text-[16px] leading-snug" style={face(p.text)}>
          абвгґдеєжзиіїйклмнопрстуфхцчшщьюя ’
        </div>
        <div className="text-[18px] tabular-nums" style={face(p.price)}>
          0123456789 ₴ € % −
        </div>
      </div>
    </div>
  );
}

/**
 * Друге коло (09.12): з першого власнику ближча «Етикетка», але жодна пара не подобається. Тримаємо її кістяк —
 * гострий заголовок + ціна як надрукована на ціннику — і пробуємо інші шрифти для обох ролей.
 */
export const PAIRS_2: Pair[] = [
  {
    id: 'tag-sharp',
    name: 'Етикетка, гостріша',
    idea: 'Та сама Geologica, але важча й щільніша; ціни — вузькі моноширинні (Martian Mono на найменшій ширині), як вибиті на стрічці.',
    display: { family: 'var(--f-geologica)', vars: "'SHRP' 100, 'CRSV' 0", weight: 800, tracking: '-0.025em' },
    price: { family: 'var(--f-martian)', vars: "'wdth' 75", weight: 700, tracking: '-0.05em' },
    text: { family: 'var(--f-geologica)', vars: "'SHRP' 0, 'CRSV' 0" },
    fonts: 'Geologica + Martian Mono',
  },
  {
    id: 'tag-plex',
    name: 'Етикетка, спокійніша',
    idea: 'Гострий заголовок лишається, а ціни — IBM Plex Mono: класичніші, менше «програмістські», ніж JetBrains.',
    display: { family: 'var(--f-geologica)', vars: "'SHRP' 80, 'CRSV' 0", weight: 700, tracking: '-0.015em' },
    price: { family: 'var(--f-plex-mono)', weight: 600, tracking: '-0.04em' },
    text: { family: 'var(--f-geologica)', vars: "'SHRP' 0, 'CRSV' 0" },
    fonts: 'Geologica + IBM Plex Mono',
  },
  {
    id: 'cut',
    name: 'Зрізані кути',
    idea: 'Tektur — кути зрізані в усіх літерах, як у вирубаних наліпок і наших прямокутних кнопок; текст — IBM Plex Sans.',
    display: { family: 'var(--f-tektur)', vars: "'wdth' 88", weight: 700, tracking: '-0.01em' },
    price: { family: 'var(--f-tektur)', vars: "'wdth' 80", weight: 800, tracking: '-0.02em' },
    text: { family: 'var(--f-plex-sans)', vars: "'wdth' 100" },
    fonts: 'Tektur + IBM Plex Sans',
  },
  {
    id: 'shelf',
    name: 'Ціновик',
    idea: 'Високі вузькі цифри, як на справжніх цінниках у залі: Sofia Sans Extra Condensed для цін і заголовків, звичайна Sofia Sans — для тексту.',
    display: { family: 'var(--f-sofia-xc)', weight: 800, tracking: '0' },
    price: { family: 'var(--f-sofia-xc)', weight: 900, tracking: '-0.01em' },
    text: { family: 'var(--f-sofia)' },
    fonts: 'Sofia Sans Extra Condensed + Sofia Sans',
  },
  {
    id: 'receipt',
    name: 'Чек',
    idea: 'Ціни крапковою матрицею, як на касовому чеку чи табло цінника; заголовки й текст — гостра Geologica.',
    display: { family: 'var(--f-geologica)', vars: "'SHRP' 100, 'CRSV' 0", weight: 700, tracking: '-0.015em' },
    price: { family: 'var(--f-handjet)', vars: "'ELSH' 2, 'ELGR' 1", weight: 600, tracking: '0.02em' },
    text: { family: 'var(--f-geologica)', vars: "'SHRP' 0, 'CRSV' 0" },
    fonts: 'Geologica + Handjet',
  },
];

/** Фрейм «Шрифт · пари» */
export function TypePairsBoard({ pairs = PAIRS, title = 'Шрифт · пари', sub = 'перший — характер: заголовки, ціни, капітелі · другий — текст · усі з українською кирилицею, OFL' }: { pairs?: Pair[]; title?: string; sub?: string }) {
  const vars = customVars(useAccent());
  return (
    <div className={`${FONT_VARS} bg-[#f7f7f5] p-8 text-[#111]`} style={vars}>
      <div className="mb-6 flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">{title}</h2>
        <span className="text-[13px] text-[#767676]">{sub}</span>
      </div>
      <div className="flex gap-6">
        {pairs.map((p) => (
          <Specimen key={p.id} p={p} />
        ))}
      </div>
    </div>
  );
}

/* ——— Свої літери ——— */

type Dots = { top: number; size: number; one: number; two: [number, number]; small: number };

/**
 * Де стоїть крапка «і» в цьому шрифті: міряємо гліфи на canvas (від базової лінії), а базову лінію в рядку —
 * з метрик шрифту й висоти рядка. Так квадрат стає рівно на місце рідної крапки, у будь-якому шрифті й кеглі.
 */
function measureDots(el: HTMLElement): Dots | null {
  const cs = getComputedStyle(el);
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const px = parseFloat(cs.fontSize);
  const lh = cs.lineHeight === 'normal' ? px * 1.2 : parseFloat(cs.lineHeight);
  const stem = ctx.measureText('ı');
  const i = ctx.measureText('і');
  const yi = ctx.measureText('ї');
  const baseline = (lh - (stem.fontBoundingBoxAscent + stem.fontBoundingBoxDescent)) / 2 + stem.fontBoundingBoxAscent;
  const size = stem.actualBoundingBoxRight + stem.actualBoundingBoxLeft;
  // Над «ї» крапки трохи менші й розведені до країв, щоб між ними лишався просвіт
  const wide = yi.actualBoundingBoxRight + yi.actualBoundingBoxLeft;
  const small = Math.min(size, wide / 2.8);
  return {
    top: baseline - i.actualBoundingBoxAscent,
    size,
    one: (stem.actualBoundingBoxRight - stem.actualBoundingBoxLeft) / 2 - size / 2,
    two: [-yi.actualBoundingBoxLeft, yi.actualBoundingBoxRight - small],
    small,
  };
}

/** Квадратна крапка в кольорі акценту над «ı» без крапки: «і», «ї» й латинська «i» отримують свою крапку */
function DotI({ n, d }: { n: 1 | 2; d: Dots | null }) {
  const xs = n === 1 ? [d?.one ?? 0] : (d?.two ?? [0, 0]);
  return (
    <span className="relative inline-block">
      ı
      {d &&
        xs.map((x, k) => (
          <span key={k} aria-hidden className="absolute bg-[var(--acc)]" style={{ width: n === 1 ? d.size : d.small, height: n === 1 ? d.size : d.small, top: d.top, left: x }} />
        ))}
    </span>
  );
}

/** Текст, де «і», «ї» та «i» мають квадратну крапку; для читачів екрана — звичайний текст */
function Dotted({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [d, setD] = useState<Dots | null>(null);
  useLayoutEffect(() => {
    let live = true;
    // Шрифт може довантажитись пізніше — міряємо, коли всі готові
    void document.fonts.ready.then(() => live && ref.current && setD(measureDots(ref.current)));
    return () => {
      live = false;
    };
  }, [text]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {[...text].map((ch, i) =>
          ch === 'і' || ch === 'i' ? <DotI key={i} n={1} d={d} /> : ch === 'ї' ? <DotI key={i} n={2} d={d} /> : <span key={i}>{ch}</span>,
        )}
      </span>
    </>
  );
}

/**
 * Своя гривня: моноштрих як у іконках — дзеркальна «S» з рисками в кольорі акценту. Висота — як у великих
 * літер (cap, частка кегля), низ — на базовій лінії, товщина штриха — як у цифр (stroke, частка кегля).
 */
function Hryvnia({ cap = 0.72, bars = 2, stroke = 0.12 }: { cap?: number; bars?: 1 | 2; stroke?: number }) {
  return (
    <svg
      viewBox="0 4 16 16"
      style={{ display: 'inline-block', height: `${cap}em`, width: 'auto', overflow: 'visible', verticalAlign: 0, marginLeft: '0.06em' }}
      fill="none"
      stroke="currentColor"
      strokeWidth={(stroke * 16) / cap}
      strokeLinecap="square"
      aria-label="₴"
      role="img"
    >
      {/* Верхній кінець ліворуч, нижній праворуч, симетрично відносно центру */}
      <path d="M3.5 7.5C4.5 5.5 6 4.5 8 4.5c2.5 0 4.5 1.5 4.5 4 0 3-9 4-9 7 0 2.5 2 4 4.5 4 2 0 3.5-1 4.5-3" />
      {bars === 2 ? <path d="M1 10.25h14M1 13.75h14" stroke="var(--acc)" /> : <path d="M1 12h14" stroke="var(--acc)" />}
    </svg>
  );
}

function Row({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[220px_1fr] gap-8 border-t border-[#e5e5e5] py-6">
      <div>
        <div className="text-[15px] font-semibold">{label}</div>
        <div className="mt-1 text-[12px] leading-snug text-[#767676]">{note}</div>
      </div>
      <div className="flex flex-wrap items-end gap-x-12 gap-y-6">{children}</div>
    </section>
  );
}

function Was({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className="whitespace-nowrap">{children}</div>
      <figcaption className="text-[11px] text-[#9a9a9a]">{caption}</figcaption>
    </figure>
  );
}

/** Фрейм «Шрифт · свої літери»: варіації поверх обраної пари */
export function GlyphsBoard() {
  const vars = customVars(useAccent());
  const [id, setId] = useState(PAIRS[0].id);
  const p = PAIRS.find((x) => x.id === id) ?? PAIRS[0];
  return (
    <div className={`${FONT_VARS} w-[1180px] bg-white p-8 text-[#111] shadow-[0_0_0_1px_#cfcfcf]`} style={vars}>
      <div className="mb-4 flex items-baseline justify-between gap-6">
        <h2 className="text-[22px] font-bold">Шрифт · свої літери</h2>
        <div role="radiogroup" aria-label="Пара" className="flex gap-px bg-[#cfcfcf] p-px text-[13px]" data-no-pan>
          {PAIRS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === id}
              onClick={() => setId(x.id)}
              className={`px-3 py-1.5 ${x.id === id ? 'bg-[#111] font-semibold text-white' : 'bg-white hover:bg-[#f5f5f5]'}`}
            >
              {x.name}
            </button>
          ))}
        </div>
      </div>

      <Row label="Знак OnniMart" note="«O» — кільце тим самим штрихом, що й іконки, у кольорі акценту; крапка над «i» — квадрат, як прямі кути кнопок.">
        <Was caption="як є">
          <span className="text-[56px] leading-none" style={face(p.display)}>
            OnniMart
          </span>
        </Was>
        <Was caption="своє «O» й крапка">
          <span className="text-[56px] leading-none" style={face(p.display)}>
            <span className="inline-block" style={{ width: '0.78em', height: '0.72em', border: '0.1em solid var(--acc)', borderRadius: '50%', marginRight: '0.04em', verticalAlign: '-0.01em' }} aria-hidden />
            <span className="sr-only">O</span>
            <Dotted text="nniMart" />
          </span>
        </Was>
      </Row>

      <Row label="«і» та «ї» з квадратною крапкою" note="Українські літери стають впізнаваним знаком бренду. Рахується з «ı» без крапки — шрифт не правимо; екранний диктор читає звичайний текст.">
        <Was caption="як є">
          <span className="text-[44px] leading-tight" style={face(p.display)}>
            Ціни їжі сьогодні
          </span>
        </Was>
        <Was caption="своя крапка">
          <span className="text-[44px] leading-tight" style={face(p.display)}>
            <Dotted text="Ціни їжі сьогодні" />
          </span>
        </Was>
      </Row>

      <Row label="Гривня ₴" note="Своя гривня — дзеркальна «S» штрихом іконок, риски — акцентом. Дві риски (як офіційний знак) або одна — тихіше.">
        <Was caption="зі шрифту">
          <span className="text-[56px] leading-none tabular-nums" style={face(p.price)}>
            31,49 ₴
          </span>
        </Was>
        <Was caption="своя, дві риски">
          <span className="text-[56px] leading-none tabular-nums" style={face(p.price)}>
            31,49 <Hryvnia />
          </span>
        </Was>
        <Was caption="своя, одна риска">
          <span className="text-[56px] leading-none tabular-nums" style={face(p.price)}>
            31,49 <Hryvnia bars={1} />
          </span>
        </Was>
      </Row>

      <Row label="Ціна як на ціннику" note="Копійки дрібніше й угорі, підкреслені — так пишуть на полицях. Гривні читаються першими, копійки не губляться.">
        <Was caption="звичайно">
          <span className="text-[56px] leading-none tabular-nums" style={face(p.price)}>
            31,49 ₴
          </span>
        </Was>
        <Was caption="копійки вгорі">
          <span className="inline-flex items-start leading-none tabular-nums" style={face(p.price)}>
            <span className="text-[56px]">31</span>
            <span className="mt-[0.12em] ml-[0.06em] flex flex-col items-start text-[26px]">
              <span className="border-b-[0.09em] border-current leading-[1.05]">49</span>
              <Hryvnia />
            </span>
          </span>
        </Was>
        <Was caption="копійки вгорі, акцент">
          <span className="inline-flex items-start leading-none text-[var(--acc-text)] tabular-nums" style={face(p.price)}>
            <span className="text-[56px]">31</span>
            <span className="mt-[0.12em] ml-[0.06em] flex flex-col items-start text-[26px]">
              <span className="border-b-[0.09em] border-current leading-[1.05]">49</span>
              <span className="text-[#111]">
                <Hryvnia />
              </span>
            </span>
          </span>
        </Was>
      </Row>

      <Row label="Підписи капітелями" note="Розріджені великі літери для дрібних підписів — замість сірого тексту; характер дає перший шрифт пари.">
        <Was caption="звичайний підпис">
          <span className="text-[13px] text-[#767676]" style={face(p.text)}>
            Ціни інших мереж
          </span>
        </Was>
        <Was caption="капітелі">
          <span className="text-[12px] uppercase" style={face(p.display, { letterSpacing: '0.16em' })}>
            Ціни інших мереж
          </span>
        </Was>
        <Was caption="капітелі, акцент">
          <span className="text-[12px] text-[var(--acc-text)] uppercase" style={face(p.display, { letterSpacing: '0.16em' })}>
            Ціни інших мереж
          </span>
        </Was>
      </Row>
    </div>
  );
}
