'use client';

import Link from 'next/link';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type { PipelineChainDto, PipelineDto, PipelineStageDto } from '@/api/generated/model';
import { RunProgress } from '@/components/RunProgress';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateTime, formatDuration, formatNumber } from '@/lib/format';
import {
  CHAIN_STATE,
  chainFraction,
  clampView,
  countryName,
  freshErrors,
  fullView,
  layoutPipeline,
  panBy,
  zoomAt,
  zoomOf,
  QUEUE_INFO,
  STAGE_ABOUT,
  STAGE_STATUS,
  STAGE_TITLES,
  type Box,
  type NodeKey,
  type QueueKey,
  type View,
} from '@/lib/pipeline-layout';

/** Схема конвеєра: SVG з вузлами стадій, черг і мереж; клік по вузлу відкриває деталі під схемою */
export function PipelineDiagram({ data }: { data: PipelineDto }) {
  const layout = useMemo(() => layoutPipeline(data), [data]);
  const [selected, setSelected] = useState<NodeKey | null>(null);
  const panel = useRef<HTMLElement>(null);
  const open = (key: NodeKey) => {
    setSelected(key);
    // Деталі під схемою: на невисокому екрані їх треба показати
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  // Масштаб і пересування: null — уся схема
  const full = useMemo(() => fullView(layout.width, layout.height), [layout.width, layout.height]);
  const [rawView, setView] = useState<View | null>(null);
  const view = rawView ? clampView(rawView, full) : full;
  const zoom = zoomOf(view, full);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  /** Масштаб у factor разів навколо точки екрана (частки ширини й висоти схеми) */
  const zoomBy = (factor: number, fx = 0.5, fy = 0.5) =>
    setView((prev) => {
      const v = prev ? clampView(prev, full) : full;
      return zoomAt(v, full, factor, v.x + fx * v.w, v.y + fy * v.h);
    });

  // Колесо з Ctrl/⌘ і щипок тачпада (браузер шле його як колесо з ctrlKey). React вішає
  // wheel пасивно, а тут треба preventDefault, інакше масштабується вся сторінка
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const fx = (event.clientX - rect.left) / rect.width;
      const fy = (event.clientY - rect.top) / rect.height;
      const factor = Math.exp(-event.deltaY * 0.0025);
      setView((prev) => {
        const v = prev ? clampView(prev, full) : full;
        return zoomAt(v, full, factor, v.x + fx * v.w, v.y + fy * v.h);
      });
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [full]);

  // Перетягування мишею; дотик лишаємо сторінці, щоб на телефоні вона прокручувалась
  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.moved) {
      // Дрібне тремтіння руки — ще клік, а не перетягування
      if (Math.hypot(dx, dy) < 4) return;
      d.moved = true;
      event.currentTarget.setPointerCapture(d.id);
    }
    const rect = event.currentTarget.getBoundingClientRect();
    d.x = event.clientX;
    d.y = event.clientY;
    setView((prev) => {
      const v = prev ? clampView(prev, full) : full;
      return panBy(v, full, (-dx / rect.width) * v.w, (-dy / rect.height) * v.h);
    });
  };
  const onPointerUp = () => {
    dragged.current = drag.current?.moved ?? false;
    drag.current = null;
  };
  // Клік, яким закінчилось перетягування, не відкриває вузол
  const onClickCapture = (event: MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    event.stopPropagation();
  };
  const onZoomKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') zoomBy(1.25);
    else if (event.key === '-' || event.key === '_') zoomBy(0.8);
    else if (event.key === '0') setView(null);
    else return;
    event.preventDefault();
  };

  const stages = new Map(data.stages.map((s) => [`stage:${s.stage}` as NodeKey, s]));
  const chains = new Map(data.chains.map((c) => [`chain:${c.slug}` as NodeKey, c]));

  const select = (key: NodeKey) => ({
    role: 'button',
    tabIndex: 0,
    onClick: () => open(key),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(key);
      }
    },
    className: 'cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-[3]',
  });

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-lg border border-slate-200 bg-white outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        tabIndex={0}
        onKeyDown={onZoomKey}
        aria-label="Схема конвеєра: + і − — масштаб, 0 — уся схема"
      >
        <ZoomControls zoom={zoom} onZoom={zoomBy} onFit={() => setView(null)} />
        <svg
          ref={svg}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          className={`block select-none text-slate-900 ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          role="group"
          aria-label="Схема конвеєра даних"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={onClickCapture}
        >
          <style>{`
            .flow { stroke-dasharray: 6 6; animation: pipeline-flow 0.9s linear infinite; }
            .pulse { animation: pipeline-pulse 1.4s ease-in-out infinite; }
            @keyframes pipeline-flow { to { stroke-dashoffset: -12; } }
            @keyframes pipeline-pulse { 50% { opacity: 0.35; } }
            @media (prefers-reduced-motion: reduce) { .flow, .pulse { animation: none; } }
          `}</style>
          {layout.labels.map((label) => (
            <text
              key={`${label.kind}:${label.x}:${label.y}`}
              x={label.x}
              y={label.y}
              className={
                label.kind === 'column'
                  ? 'fill-slate-500 text-[12px] font-semibold uppercase tracking-wide'
                  : label.kind === 'group'
                    ? 'fill-slate-700 text-[13px] font-semibold'
                    : 'fill-slate-400 text-[11px]'
              }
            >
              {label.text}
            </text>
          ))}

          {layout.edges.map((edge) => (
            <path
              key={`${edge.from}->${edge.to}`}
              d={edge.d}
              fill="none"
              stroke={edge.tone === 'error' ? '#fca5a5' : edge.active ? '#2563eb' : '#cbd5e1'}
              strokeWidth={edge.active ? 2 : 1.25}
              strokeDasharray={edge.tone === 'error' ? '4 4' : undefined}
              className={edge.active ? 'flow' : undefined}
            />
          ))}

          {[...layout.boxes].map(([key, box]) => {
            const props = { ...select(key), 'aria-pressed': selected === key };
            const isSelected = selected === key;
            if (key.startsWith('stage:')) {
              const stage = stages.get(key);
              if (!stage) return null;
              return (
                <g key={key} {...props} aria-label={STAGE_TITLES[stage.stage]}>
                  <StageNode box={box} stage={stage} selected={isSelected} generatedAt={data.generatedAt} />
                </g>
              );
            }
            if (key.startsWith('chain:')) {
              const chain = chains.get(key);
              if (!chain) return null;
              return (
                <g key={key} {...props} aria-label={chain.name}>
                  <ChainNode box={box} chain={chain} selected={isSelected} />
                </g>
              );
            }
            const queue = key.slice('queue:'.length) as QueueKey;
            return (
              <g key={key} {...props} aria-label={QUEUE_INFO[queue].title}>
                <QueueNode box={box} queue={queue} data={data} selected={isSelected} />
              </g>
            );
          })}
        </svg>
      </div>
      <aside ref={panel} className="scroll-mb-4 rounded-lg border border-slate-200 bg-white p-4 text-sm">
        {selected ? <Details selected={selected} data={data} stages={stages} chains={chains} /> : <Legend />}
      </aside>
    </div>
  );
}

const frame = (box: Box, color: string, selected: boolean, dashed = false) => (
  <rect
    x={box.x}
    y={box.y}
    width={box.w}
    height={box.h}
    rx={6}
    fill={selected ? '#eff6ff' : '#ffffff'}
    stroke={selected ? '#1d4ed8' : color}
    strokeWidth={selected ? 2.5 : 1.5}
    strokeDasharray={dashed ? '5 4' : undefined}
  />
);

function Bar({
  x,
  y,
  w,
  fraction,
  color,
  busy,
}: {
  x: number;
  y: number;
  w: number;
  fraction: number | null;
  color: string;
  busy: boolean;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={6} rx={3} fill="#f1f5f9" />
      {fraction !== null ? (
        <rect x={x} y={y} width={Math.max(w * fraction, 4)} height={6} rx={3} fill={color} />
      ) : (
        busy && <rect x={x} y={y} width={w / 3} height={6} rx={3} fill={color} opacity={0.6} className="pulse" />
      )}
    </g>
  );
}

function StageNode({
  box,
  stage,
  selected,
  generatedAt,
}: {
  box: Box;
  stage: PipelineStageDto;
  selected: boolean;
  generatedAt: string;
}) {
  const status = STAGE_STATUS[stage.status];
  const busy = stage.status === 'running' || stage.status === 'retrying';
  const fresh = freshErrors(stage, generatedAt);
  const pad = 12;
  const counter =
    stage.done !== null
      ? `${formatNumber(stage.done)}${stage.total !== null ? ` / ${formatNumber(stage.total)}` : ''}${stage.rate ? ` · ${formatNumber(stage.rate)}/с` : ''}`
      : null;
  return (
    <>
      {frame(box, status.color, selected, stage.status === 'offline')}
      <text x={box.x + pad} y={box.y + 22} className="text-[14px] font-semibold" fill="#0f172a">
        {STAGE_TITLES[stage.stage]}
      </text>
      <circle cx={box.x + pad + 4} cy={box.y + 39} r={4} fill={status.color} className={busy ? 'pulse' : undefined} />
      <text x={box.x + pad + 14} y={box.y + 43} className="text-[12px] font-medium" fill={status.color}>
        {status.label}
        {stage.fraction !== null && busy ? ` · ${Math.round(stage.fraction * 100)} %` : ''}
      </text>
      <text x={box.x + pad} y={box.y + 62} className="text-[11px]" fill="#475569">
        {clip(busy ? (stage.phase ?? '') : (stage.summary ?? 'ще не запускалось'), 26)}
      </text>
      {counter && (
        <text x={box.x + pad} y={box.y + 78} className="text-[11px] tabular-nums" fill="#64748b">
          {counter}
        </text>
      )}
      <Bar
        x={box.x + pad}
        y={box.y + box.h - 22}
        w={box.w - 2 * pad}
        fraction={busy ? stage.fraction : stage.status === 'idle' && stage.finishedAt ? 1 : null}
        color={busy ? status.color : '#cbd5e1'}
        busy={busy}
      />
      {stage.errors.length > 0 && (
        <ErrorBadge x={box.x + box.w - 14} y={box.y + 14} count={stage.errors.length} hot={fresh > 0} />
      )}
    </>
  );
}

function ErrorBadge({ x, y, count, hot }: { x: number; y: number; count: number; hot: boolean }) {
  return (
    <g>
      <title>{hot ? 'Є помилки за останню добу' : 'Давніші помилки'}</title>
      <circle cx={x} cy={y} r={10} fill={hot ? '#dc2626' : '#cbd5e1'} />
      <text x={x} y={y + 4} textAnchor="middle" className="text-[11px] font-bold tabular-nums" fill="#ffffff">
        {count}
      </text>
    </g>
  );
}

function ChainNode({ box, chain, selected }: { box: Box; chain: PipelineChainDto; selected: boolean }) {
  const state = CHAIN_STATE[chain.state];
  const run = chain.run;
  const running = chain.state === 'running' || chain.state === 'stalled';
  const fraction = chainFraction(chain);
  const progress = chain.progress;
  const percent = fraction !== null ? ` · ${Math.round(fraction * 100)} %` : '';
  // Живий прогрес парсера — категорія; без нього — скільки товарів уже записав воркер
  const right =
    running && progress
      ? `кат. ${progress.categoryIndex}/${progress.categories}${percent}`
      : running && run
        ? `${formatNumber(run.itemsSeen)} тов.${percent}`
        : state.label;
  return (
    <>
      {frame(box, '#e2e8f0', selected, chain.state === 'disabled')}
      <rect
        x={box.x}
        y={box.y}
        width={5}
        height={box.h}
        rx={2}
        fill={state.color}
        className={chain.state === 'running' ? 'pulse' : undefined}
      />
      <text
        x={box.x + 14}
        y={box.y + 22}
        className="text-[12px] font-medium"
        fill={chain.scrapeEnabled ? '#0f172a' : '#94a3b8'}
      >
        {clip(chain.name, 18)}
      </text>
      <text
        x={box.x + box.w - 10}
        y={box.y + 22}
        textAnchor="end"
        className="text-[11px] tabular-nums"
        fill={state.color === '#cbd5e1' ? '#94a3b8' : state.color}
      >
        {right}
      </text>
      {running && run && (
        <Bar x={box.x + 14} y={box.y + box.h - 8} w={box.w - 24} fraction={fraction} color={state.color} busy />
      )}
    </>
  );
}

function QueueNode({
  box,
  queue,
  data,
  selected,
}: {
  box: Box;
  queue: QueueKey;
  data: PipelineDto;
  selected: boolean;
}) {
  const info = QUEUE_INFO[queue];
  const q = data.queues;
  const count = q ? q[queue] : null;
  const processing = q ? (queue === 'tasks' ? q.tasksProcessing : queue === 'results' ? q.resultsProcessing : 0) : 0;
  const alarm = queue === 'dead' && (count ?? 0) > 0;
  const color = alarm ? '#dc2626' : (count ?? 0) > 0 ? '#2563eb' : '#94a3b8';
  return (
    <>
      {frame(box, alarm ? '#fca5a5' : '#cbd5e1', selected, queue === 'dead' && !alarm)}
      <text x={box.x + 10} y={box.y + 18} className="font-mono text-[10px]" fill="#64748b">
        {info.key}
      </text>
      <text x={box.x + 10} y={box.y + 44} className="text-[20px] font-semibold tabular-nums" fill={color}>
        {count === null ? '—' : formatNumber(count)}
      </text>
      <text x={box.x + 10} y={box.y + 62} className="text-[10px] tabular-nums" fill="#64748b">
        {processing > 0 ? `+ ${formatNumber(processing)} у роботі` : info.title}
      </text>
    </>
  );
}

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 py-1.5 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

function Details({
  selected,
  data,
  stages,
  chains,
}: {
  selected: NodeKey;
  data: PipelineDto;
  stages: Map<NodeKey, PipelineStageDto>;
  chains: Map<NodeKey, PipelineChainDto>;
}) {
  const stage = stages.get(selected);
  if (stage) {
    const status = STAGE_STATUS[stage.status];
    return (
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-base font-semibold">{STAGE_TITLES[stage.stage]}</h2>
          <p className="text-slate-600">{STAGE_ABOUT[stage.stage]}</p>
          <dl>
            <Row label="Стан">
              <span style={{ color: status.color }} className="font-medium">
                {status.label}
              </span>
            </Row>
            {stage.phase && <Row label="Фаза">{stage.phase}</Row>}
            {stage.done !== null && (
              <Row label="Зроблено">
                {formatNumber(stage.done)}
                {stage.total !== null && ` з ${formatNumber(stage.total)}`}
                {stage.fraction !== null && ` (${Math.round(stage.fraction * 100)} %)`}
              </Row>
            )}
            {stage.rate !== null && <Row label="Швидкість">{formatNumber(stage.rate)} за с</Row>}
            <Row label="Почато">{formatDateTime(stage.startedAt)}</Row>
            <Row label="Завершено">{formatDateTime(stage.finishedAt)}</Row>
            <Row label="Оновлено">{formatDateTime(stage.updatedAt)}</Row>
          </dl>
        </div>
        <div className="space-y-3">
          {stage.summary && (
            <p className="rounded bg-slate-50 p-2 text-slate-700">
              <span className="text-slate-500">Підсумок: </span>
              {stage.summary}
            </p>
          )}
          <Errors errors={stage.errors} />
        </div>
      </div>
    );
  }

  const chain = chains.get(selected);
  if (chain) {
    const state = CHAIN_STATE[chain.state];
    const run = chain.run;
    return (
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-base font-semibold">{chain.name}</h2>
          <dl>
            <Row label="Країна">{countryName(chain.countryCode)}</Row>
            <Row label="Джерело">{chain.source === 'open-prices' ? 'Open Prices (відкрита база)' : 'сайт мережі'}</Row>
            <Row label="Стан">
              <span
                style={{
                  color: state.color === '#cbd5e1' ? '#64748b' : state.color,
                }}
                className="font-medium"
              >
                {state.label}
              </span>
            </Row>
            <Row label="Збір за розкладом">{chain.scrapeEnabled ? 'увімкнено' : 'вимкнено'}</Row>
          </dl>
          {chain.state === 'stalled' && (
            <p className="rounded bg-orange-50 p-2 text-orange-800">
              Запуск RUNNING, але парсер не оновлює heartbeat. Обслуговування зніме його через 20 хв після старту.
            </p>
          )}
          <Link href={`/admin/listings?chain=${chain.slug}`} className="inline-block text-blue-700 hover:underline">
            Картки мережі →
          </Link>
        </div>
        {run ? (
          <div className="space-y-2">
            <h3 className="font-medium">Останній запуск</h3>
            <div className="flex items-center gap-2">
              <StatusBadge status={run.status} />
              <span className="text-xs text-slate-500">{run.trigger}</span>
            </div>
            <RunProgress run={run} />
            {chain.progress && (
              <dl className="rounded bg-blue-50 px-2">
                <Row label="Категорія">
                  {chain.progress.category} ({chain.progress.categoryIndex} з {chain.progress.categories})
                </Row>
                <Row label="Сторінка категорії">
                  {chain.progress.page}
                  {chain.progress.lastPage !== null && ` з ${chain.progress.lastPage}`}
                </Row>
                <Row label="Парсер зібрав">
                  {formatNumber(chain.progress.pages)} стор. · {formatNumber(chain.progress.items)} тов.
                </Row>
                <Row label="Остання сторінка">{formatDateTime(chain.progress.at)}</Row>
              </dl>
            )}
            <dl>
              <Row label="Почато">{formatDateTime(run.startedAt)}</Row>
              <Row label="Тривалість">{formatDuration(run.startedAt, run.finishedAt)}</Row>
              <Row label="Сторінок">{formatNumber(run.pagesFetched)}</Row>
              <Row label="Товарів">{formatNumber(run.itemsSeen)}</Row>
              <Row label="Змінено">{formatNumber(run.itemsChanged)}</Row>
              <Row label="Не оброблено">{formatNumber(run.itemsFailed)}</Row>
            </dl>
            {run.error && (
              <p className="whitespace-pre-wrap break-words rounded bg-red-50 p-2 text-xs text-red-800">{run.error}</p>
            )}
          </div>
        ) : (
          <p className="text-slate-500">Ще не запускалась.</p>
        )}
      </div>
    );
  }

  const queue = selected.slice('queue:'.length) as QueueKey;
  const info = QUEUE_INFO[queue];
  const q = data.queues;
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">{info.title}</h2>
      <p className="font-mono text-xs text-slate-500">{info.key}</p>
      <p className="text-slate-600">{info.about}</p>
      {q ? (
        <dl>
          <Row label="У черзі">{formatNumber(q[queue])}</Row>
          {queue === 'tasks' && <Row label="У роботі парсера">{formatNumber(q.tasksProcessing)}</Row>}
          {queue === 'results' && <Row label="У роботі воркера">{formatNumber(q.resultsProcessing)}</Row>}
        </dl>
      ) : (
        <p className="text-red-700">Redis недоступний — довжина черги невідома.</p>
      )}
    </div>
  );
}

function Errors({ errors }: { errors: PipelineStageDto['errors'] }) {
  if (errors.length === 0) return <p className="text-slate-500">Помилок не було.</p>;
  return (
    <div className="space-y-1">
      <h3 className="font-medium">Останні помилки</h3>
      <ul className="space-y-1.5">
        {errors.map((error) => (
          <li key={`${error.at}:${error.message}`} className="rounded bg-red-50 p-2 text-xs text-red-900">
            <div className="text-red-600 tabular-nums">
              {formatDateTime(error.at)}
              {error.repeat > 1 && ` · ×${error.repeat}`}
            </div>
            <div className="break-words">{error.message}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Legend() {
  const item = (color: string, label: string, dashed = false) => (
    <li key={label} className="flex items-center gap-2">
      <span
        className="inline-block h-3 w-3 rounded-sm border-2"
        style={{ borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }}
      />
      {label}
    </li>
  );
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div>
        <h2 className="mb-2 font-semibold">Стадії воркера</h2>
        <ul className="space-y-1 text-slate-600">
          {Object.entries(STAGE_STATUS).map(([key, s]) => item(s.color, s.label, key === 'offline'))}
        </ul>
      </div>
      <div>
        <h2 className="mb-2 font-semibold">Мережі</h2>
        <ul className="space-y-1 text-slate-600">{Object.values(CHAIN_STATE).map((s) => item(s.color, s.label))}</ul>
      </div>
      <div className="space-y-2 text-slate-600">
        <h2 className="font-semibold text-slate-900">Як читати</h2>
        <p>Синя пунктирна лінія рухається — цим шляхом зараз ідуть дані.</p>
        <p>Червоний кружок з числом — помилки за останню добу, сірий — давніші.</p>
        <p>Натисніть на вузол, щоб побачити фазу, лічильники, підсумок і тексти помилок.</p>
      </div>
    </div>
  );
}

function ZoomControls({ zoom, onZoom, onFit }: { zoom: number; onZoom: (factor: number) => void; onFit: () => void }) {
  const button =
    'h-8 min-w-8 rounded border border-slate-200 bg-white px-2 text-sm text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40';
  return (
    <div className="absolute right-2 top-2 z-10 flex items-center gap-1">
      <span className="hidden text-xs text-slate-400 lg:inline">
        Ctrl + колесо або щипок — масштаб, перетягування — пересування
      </span>
      <button type="button" className={button} onClick={() => onZoom(0.8)} disabled={zoom <= 1} aria-label="Віддалити">
        −
      </button>
      <span className="w-12 text-center text-xs tabular-nums text-slate-600">{Math.round(zoom * 100)} %</span>
      <button type="button" className={button} onClick={() => onZoom(1.25)} disabled={zoom >= 6} aria-label="Наблизити">
        +
      </button>
      <button type="button" className={button} onClick={onFit} disabled={zoom <= 1}>
        Уся схема
      </button>
    </div>
  );
}
