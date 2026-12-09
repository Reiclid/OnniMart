'use client';

import { DirectionSticker, KINDS, type Kind, type Style } from './directions';
import { EDITION_NAMES, type Edition } from './foil';
import { harmony, SCHEMES, vivid, type Scheme } from './palette';

export interface Tune {
  /** Базовий відтінок OKLCH, градуси */
  hue: number;
  /** Знос наклейок у фреймі гармоній, 0…1 */
  wear: number;
}

/** Кольорове коло OKLCH з точками схеми й фігурою між ними (лінія, трикутник, квадрат) */
function Wheel({ hues, size = 132 }: { hues: number[]; size?: number }) {
  const stops = Array.from({ length: 37 }, (_, i) => `${vivid(0.75, i * 10)} ${i * 10}deg`).join(', ');
  const r = size / 2, ring = r - 10;
  const pt = (h: number) => [r + ring * Math.sin((h * Math.PI) / 180), r - ring * Math.cos((h * Math.PI) / 180)];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(${stops})` }} />
      <div className="absolute rounded-full bg-surface" style={{ inset: 20 }} />
      <svg className="absolute inset-0" viewBox={`0 0 ${size} ${size}`} aria-hidden>
        {hues.length > 1 && <polygon points={hues.map((h) => pt(h).join(',')).join(' ')} fill="none" stroke="#121212" strokeWidth={1} />}
        {hues.map((h, i) => {
          const [x, y] = pt(h);
          return <circle key={i} cx={x} cy={y} r={i === 0 ? 6 : 4.5} fill={vivid(0.75, h)} stroke="#121212" strokeWidth={1.5} />;
        })}
      </svg>
    </div>
  );
}

/**
 * Фрейм «Блискітки + знос + гармонії» (08.12): обраний напрям — голо-вініл з блискітками, напис
 * на білій обвідці, щоб читався; кольори — зі схем кольорового кола від базового відтінку.
 */
export function HarmonyBoard({ tune }: { tune: Tune }) {
  const wears = [0, 0.25, 0.5, 0.75, 1];
  const liked = harmony('liked', tune.hue);
  return (
    <div className="space-y-8 bg-surface p-8" style={{ width: 860 }}>
      <section className="space-y-3">
        <h3 className="text-title-sm font-semibold">Знос: від щойно з аркуша до потертої</h3>
        <div className="flex items-end gap-6">
          {wears.map((w) => (
            <div key={w} className="flex flex-col items-center gap-2">
              <span className="grid size-28 place-items-center bg-page">
                <DirectionSticker kind="new" dir="sparkle" wear={w} plate={liked[0].plate} ink={liked[0].ink} />
              </span>
              <span className="text-caption text-fg-muted tabular-nums">знос {Math.round(w * 100)}%</span>
            </div>
          ))}
        </div>
      </section>
      {(Object.keys(SCHEMES) as Scheme[]).map((scheme) => {
        const colors = harmony(scheme, tune.hue);
        return (
          <section key={scheme} className="flex items-center gap-8">
            <Wheel hues={colors.map((c) => c.hue)} />
            <div className="w-44 space-y-2">
              <div className="font-semibold">{SCHEMES[scheme].name}</div>
              <div className="flex gap-1">
                {colors.map((c) => (
                  <span key={c.hue} className="size-6 border-[0.5px] border-line-strong" style={{ background: c.plate }} title={c.plate} />
                ))}
              </div>
              <div className="font-mono text-caption text-fg-muted">{colors.map((c) => c.plate).join(' ')}</div>
            </div>
            {KINDS.map((k, i) => {
              const c = colors[i % colors.length];
              return (
                <span key={k} className="grid h-24 w-28 place-items-center bg-page">
                  <DirectionSticker kind={k} dir="sparkle" wear={tune.wear} plate={c.plate} ink={c.ink} rotate={[-7, 5, -3][i]} />
                </span>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export function HarmonyControls({ tune, onChange }: { tune: Tune; onChange: (t: Tune) => void }) {
  return (
    <div className="space-y-4">
      <label className="block space-y-1">
        <span className="flex justify-between text-caption text-fg-muted">
          <span>Базовий відтінок</span>
          <span className="tabular-nums">{tune.hue}°</span>
        </span>
        <input type="range" min={0} max={359} value={tune.hue} onChange={(e) => onChange({ ...tune, hue: Number(e.target.value) })} className="w-full" style={{ accentColor: vivid(0.7, tune.hue) }} />
      </label>
      <label className="block space-y-1">
        <span className="flex justify-between text-caption text-fg-muted">
          <span>Знос наклейок</span>
          <span className="tabular-nums">{Math.round(tune.wear * 100)}%</span>
        </span>
        <input type="range" min={0} max={100} value={Math.round(tune.wear * 100)} onChange={(e) => onChange({ ...tune, wear: Number(e.target.value) / 100 })} className="w-full" />
      </label>
      <p className="text-caption text-fg-muted">Напис — темний відтінок іншого кольору схеми з контрастом ≥ 4,5 до плашки.</p>
    </div>
  );
}

/**
 * Фрейм «Ефекти як у Balatro»: ті самі стікери під п'ятьма ефектами — кожен окрема програма
 * шейдера (фольга, голограма, поліхром, негатив). Ідея з карт гри, код свій.
 */
export function EditionsBoard({ tune }: { tune: Tune }) {
  const liked = harmony('liked', tune.hue);
  const cells: [Kind, Style][] = [
    ['discount', 'vinyl'],
    ['new', 'vinyl'],
    ['new', 'sparkle'],
    ['oneplus', 'vinyl'],
  ];
  return (
    <div className="bg-surface p-8">
      <div className="grid items-center gap-x-6 gap-y-4" style={{ gridTemplateColumns: '200px repeat(4, 104px)' }}>
        {(Object.keys(EDITION_NAMES) as Edition[]).map((fx) => (
          <Row key={fx} label={EDITION_NAMES[fx]}>
            {cells.map(([kind, dir], i) => (
              <span key={i} className="grid h-24 place-items-center bg-page">
                <DirectionSticker kind={kind} dir={dir} fx={fx} wear={tune.wear} plate={liked[0].plate} ink={liked[0].ink} rotate={[-6, 4, -3, 5][i]} />
              </span>
            ))}
          </Row>
        ))}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="font-semibold">{label}</span>
      {children}
    </>
  );
}
