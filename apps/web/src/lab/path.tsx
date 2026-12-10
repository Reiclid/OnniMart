import type { Board } from './boards';

export type Status = NonNullable<Board['status']>;

export const STATUS: Record<Status, { label: string; className: string }> = {
  alive: { label: 'живе', className: 'border-black bg-black text-white' },
  partial: { label: 'частково', className: 'border-[#555] text-[#333]' },
  old: { label: 'попередня', className: 'border-[#b8b8b8] text-[#767676]' },
  dead: { label: 'тупик', className: 'border-[#b8b8b8] text-[#9a9a9a] line-through' },
};

export function StatusChip({ status }: { status: Status }) {
  return <span className={`border px-1 text-[10px] leading-[14px] font-semibold no-underline ${STATUS[status].className}`}>{STATUS[status].label}</span>;
}

type Node = { id: string; open: string; title: string; sub: string; status?: Status; x: number; y: number; planned?: boolean };
type Edge = { from: string; to: string; label?: string };

const W = 230;
const H = 92;

const NODES: Node[] = [
  { id: 'site', open: 'card-old', title: 'Вітрина зараз', sub: 'картка й головна сайту', x: 0, y: 200 },
  { id: 'stickers', open: 'harmony', title: 'Наклейки', sub: 'голо-вініл, шейдери Balatro', status: 'dead', x: 330, y: 40 },
  { id: 'concept', open: 'concept-kit', title: 'Концепт «креслення»', sub: 'стиль — ні; дизеринг і 3D беремо', status: 'partial', x: 330, y: 360 },
  { id: 'wf1', open: 'wf-product-mobile', title: '1 · розмітка', sub: 'сірі каркаси: головна й товар', status: 'old', x: 660, y: 200 },
  { id: 'wf2', open: 'wf-product-mobile-2', title: '2 · + рух', sub: 'лінза, барабан, лічильник ціни', status: 'old', x: 990, y: 200 },
  { id: 'icons', open: 'icons', title: 'Іконки · набір 1', sub: '33 іконки, сітка 24', status: 'old', x: 990, y: 40 },
  { id: 'wf3', open: 'wf-product-mobile-3', title: '3 · + іконки', sub: 'усі каркаси з іконками', status: 'old', x: 1320, y: 200 },
  { id: 'icons2', open: 'icons-2', title: 'Іконки · набір 2', sub: 'зазори, прапор і валюта, рух', status: 'alive', x: 1650, y: 40 },
  { id: 'wf4', open: 'wf-product-mobile-4', title: '4 · живі іконки', sub: 'натискання, затискання, спокій', status: 'old', x: 1650, y: 200 },
  { id: 'palette', open: 'palette', title: 'Палітра 1', sub: 'тьмяний океан, бліде небо', status: 'dead', x: 1980, y: 40 },
  { id: 'wf5o', open: 'wf-product-mobile-5o', title: '5 · синій океан', sub: 'тьмяно', status: 'dead', x: 1980, y: 200 },
  { id: 'wf5s', open: 'wf-product-mobile-5s', title: '5 · блакитне небо', sub: 'блідо', status: 'dead', x: 1980, y: 360 },
  { id: 'palette2', open: 'palette-2', title: 'Палітра 2 · насичені', sub: 'межа sRGB, тон зсувається', status: 'alive', x: 2310, y: 40 },
  { id: 'wf6o', open: 'wf-product-mobile-6o', title: '6 · океан насичений', sub: 'кобальт, білий текст', status: 'alive', x: 2310, y: 200 },
  { id: 'wf6s', open: 'wf-product-mobile-6s', title: '6 · небо насичене', sub: 'лазур, темний текст', status: 'alive', x: 2310, y: 360 },
  { id: 'wheel', open: 'wheel', title: 'Палітра 3 · коло', sub: 'будь-який тон, схеми', status: 'alive', x: 2640, y: 40 },
  { id: 'wf7', open: 'wf-product-mobile-7', title: '7 · свій акцент', sub: 'колір із кола наживо', status: 'alive', x: 2640, y: 200 },
  { id: 'type', open: 'type', title: 'Шрифт · пари', sub: 'ближча «Етикетка», але не те', status: 'partial', x: 2970, y: 40 },
  { id: 'type2', open: 'type-2', title: 'Шрифт · пари 2', sub: 'не те; ролі змішані', status: 'dead', x: 3300, y: 40 },
  { id: 'roles', open: 'roles', title: 'Шрифт · ролі', sub: 'Rubik + Unbounded, але «о» не кругле', status: 'partial', x: 3630, y: 40 },
  { id: 'roles2', open: 'roles-2', title: 'Шрифт · ролі 2', sub: 'геометричні; обрано Medeo', status: 'partial', x: 3960, y: 40 },
  { id: 'medeo', open: 'medeo', title: 'Шрифт · Medeo', sub: 'Sans 400 + Sans 800 дисплейний', status: 'alive', x: 4290, y: 40 },
  { id: 'glyphs', open: 'glyphs', title: 'Свої літери', sub: 'відкладено', status: 'old', x: 3300, y: 360 },
  { id: 'menus', open: 'menus', title: 'Рух · списки', sub: 'список C, пошук B, категорії E3', status: 'alive', x: 4620, y: 40 },
  { id: 'shapes', open: 'shapes', title: '3D · тіла', sub: 'обрано 1, 3, 4, 5, 6, 8', status: 'alive', x: 4950, y: 40 },
  { id: 'pages', open: 'pages', title: 'Сторінки · телефон', sub: '23 сторінки з Фігми', status: 'alive', x: 5280, y: 40 },
  { id: 'tabs', open: 'tabs', title: 'Рух · вкладки', sub: 'A B D ближчі, але не вразили', status: 'partial', x: 5610, y: 40 },
  { id: 'tabs2', open: 'tabs-2', title: 'Рух · вкладки 2', sub: 'обрано 3 «з глибини»', status: 'partial', x: 5940, y: 40 },
  { id: 'tabs3', open: 'tabs-3', title: 'Рух · глибина', sub: 'кращі 3, 3а, 3в; таб-бар Т1', status: 'partial', x: 6270, y: 40 },
  { id: 'tabs4', open: 'tabs-4', title: 'Рух · вкладки 4', sub: 'обрано 4а; 4в — запасний', status: 'alive', x: 6600, y: 40 },
  { id: 'controls', open: 'controls', title: 'Свої перемикачі', sub: 'обрано S2 S3 C2 R3', status: 'partial', x: 5610, y: 200 },
  { id: 'controls2', open: 'controls-2', title: 'Перемикачі 2', sub: 'обрано S3, C2, R3 — у сторінках', status: 'alive', x: 5940, y: 200 },
  { id: 'snapshot', open: 'snapshot', title: 'Зріз 10.12', sub: 'усе обране — у застосунку', status: 'alive', x: 6930, y: 200 },
  { id: 'next', open: 'snapshot', title: 'далі', sub: 'серце на картці, «поділитися»', planned: true, x: 7260, y: 200 },
];

const EDGES: Edge[] = [
  { from: 'site', to: 'stickers' },
  { from: 'site', to: 'concept' },
  { from: 'concept', to: 'wf1', label: 'з нуля' },
  { from: 'wf1', to: 'wf2', label: '+ рух' },
  { from: 'wf2', to: 'wf3', label: '+ іконки' },
  { from: 'icons', to: 'wf3' },
  { from: 'icons', to: 'icons2', label: '+ зазори, рух' },
  { from: 'wf3', to: 'wf4', label: '+ живі' },
  { from: 'icons2', to: 'wf4' },
  { from: 'wf4', to: 'wf5o', label: '+ океан' },
  { from: 'wf4', to: 'wf5s', label: '+ небо' },
  { from: 'palette', to: 'wf5o' },
  { from: 'palette', to: 'palette2', label: '+ насиченість' },
  { from: 'palette2', to: 'wf6o' },
  { from: 'wf5o', to: 'wf6o', label: 'насиченіше' },
  { from: 'wf5s', to: 'wf6s', label: 'насиченіше' },
  { from: 'palette2', to: 'wheel', label: '+ коло' },
  { from: 'wheel', to: 'wf7' },
  { from: 'wf6o', to: 'wf7', label: 'свій тон' },
  { from: 'wf7', to: 'snapshot' },
  { from: 'type', to: 'glyphs', label: '+ свої літери' },
  { from: 'type', to: 'type2', label: '+ навколо «Етикетки»' },
  { from: 'type2', to: 'roles', label: '+ окремо за ролями' },
  { from: 'roles', to: 'roles2', label: '+ кругле «о»' },
  { from: 'roles2', to: 'medeo', label: '+ Medeo' },
  { from: 'medeo', to: 'menus', label: '+ списки й категорії' },
  { from: 'menus', to: 'shapes', label: '+ 3D' },
  { from: 'shapes', to: 'pages', label: '+ сторінки' },
  { from: 'pages', to: 'tabs', label: '+ переходи' },
  { from: 'tabs', to: 'tabs2', label: '+ коло 2' },
  { from: 'pages', to: 'controls', label: '+ свої елементи' },
  { from: 'tabs2', to: 'tabs3', label: '+ доробки глибини' },
  { from: 'controls', to: 'controls2', label: '+ сміливіше 3D' },
  { from: 'tabs3', to: 'tabs4', label: '+ коло 4' },
  { from: 'tabs4', to: 'snapshot' },
  { from: 'controls2', to: 'snapshot' },
  { from: 'wf6s', to: 'snapshot' },
  { from: 'snapshot', to: 'next' },
];

/** Карта шляху: які гілки пробували, які стали тупиком і звідки розвиваємось далі. Клік — до фрейму. */
export function PathMap() {
  const at = (id: string) => NODES.find((n) => n.id === id)!;
  return (
    <div className="bg-white p-8 font-sans text-[#111] shadow-[0_0_0_1px_#cfcfcf]">
      <div className="mb-6 flex items-baseline justify-between gap-8">
        <h2 className="text-[22px] font-bold">Шлях змін</h2>
        <div className="flex items-center gap-3 text-[12px] text-[#555]">
          {(Object.keys(STATUS) as Status[]).map((s) => (
            <span key={s} className="flex items-center gap-1">
              <StatusChip status={s} />
              {{ alive: 'розвиваємо', partial: 'беремо окремі ідеї', old: 'попередня версія', dead: 'далі не йдемо' }[s]}
            </span>
          ))}
        </div>
      </div>
      <div className="relative" style={{ width: Math.max(...NODES.map((n) => n.x)) + W, height: Math.max(...NODES.map((n) => n.y)) + H }}>
        <svg className="absolute inset-0 overflow-visible" width="100%" height="100%" aria-hidden>
          <defs>
            <marker id="path-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10" fill="none" stroke="#555" strokeWidth={1.5} />
            </marker>
          </defs>
          {EDGES.map((e) => {
            const a = at(e.from);
            const b = at(e.to);
            const vertical = a.x === b.x;
            const [sx, sy] = vertical ? [a.x + W / 2, a.y + H] : [a.x + W, a.y + H / 2];
            const [ex, ey] = vertical ? [b.x + W / 2, b.y] : [b.x, b.y + H / 2];
            const mx = (sx + ex) / 2;
            const d = vertical ? `M${sx} ${sy}V${ey}` : `M${sx} ${sy}H${mx}V${ey}H${ex}`;
            return (
              <g key={`${e.from}-${e.to}`}>
                <path d={d} fill="none" stroke="#555" strokeWidth={1.5} strokeDasharray={b.planned || b.status === 'dead' ? '5 4' : undefined} markerEnd="url(#path-head)" />
                {e.label && (
                  <text x={mx} y={Math.min(sy, ey) - 8} textAnchor="middle" className="fill-[#333] text-[12px] font-semibold">
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {NODES.map((n) => (
          <a
            key={n.id}
            href={`#${n.open}`}
            className={`absolute flex flex-col items-start gap-1 border bg-white p-3 text-left hover:bg-[#f5f5f5] ${n.planned ? 'border-dashed border-[#9a9a9a]' : n.status === 'alive' ? 'border-2 border-black' : 'border-[#9a9a9a]'}`}
            style={{ left: n.x, top: n.y, width: W, height: H }}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className={`text-[15px] font-bold ${n.status === 'dead' ? 'text-[#8a8a8a]' : ''}`}>{n.title}</span>
              {n.status && <StatusChip status={n.status} />}
            </span>
            <span className="text-[12px] leading-snug text-[#767676]">{n.sub}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
