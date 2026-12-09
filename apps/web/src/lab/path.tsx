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
  { id: 'icons', open: 'icons', title: 'Набір іконок', sub: '33 іконки, сітка 24', status: 'alive', x: 990, y: 40 },
  { id: 'wf3', open: 'wf-product-mobile-3', title: '3 · + іконки', sub: 'усі каркаси з іконками', status: 'alive', x: 1320, y: 200 },
  { id: 'next', open: 'wf-product-mobile-3', title: 'далі', sub: 'колір, шрифт, справжні фото', planned: true, x: 1320, y: 400 },
];

const EDGES: Edge[] = [
  { from: 'site', to: 'stickers' },
  { from: 'site', to: 'concept' },
  { from: 'concept', to: 'wf1', label: 'з нуля' },
  { from: 'wf1', to: 'wf2', label: '+ рух' },
  { from: 'wf2', to: 'wf3', label: '+ іконки' },
  { from: 'icons', to: 'wf3' },
  { from: 'wf3', to: 'next' },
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
      <div className="relative" style={{ width: 1320 + W, height: 400 + H }}>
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
