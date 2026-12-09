import type { PipelineChainDto, PipelineDto, PipelineStageDto } from '@/api/generated/model';

/**
 * Розкладка схеми конвеєра (/admin/pipeline) без React: координати вузлів і ребер у SVG.
 * Колонки зліва направо — шлях даних: Планувальник → scraper:tasks → мережі →
 * scraper:results → Запис → Зіставлення → Пошук. Обслуговування й курси — під планувальником.
 */

export type NodeKey = `stage:${string}` | `chain:${string}` | `queue:${QueueKey}`;
export type QueueKey = 'tasks' | 'results' | 'dead' | 'matchingRequests';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Edge {
  from: NodeKey;
  to: NodeKey;
  d: string;
  /** Дані зараз ідуть цим ребром — анімація */
  active: boolean;
  tone: 'flow' | 'error';
}

export interface Label {
  x: number;
  y: number;
  text: string;
  kind: 'column' | 'group' | 'source';
}

export interface Layout {
  width: number;
  height: number;
  boxes: Map<NodeKey, Box>;
  edges: Edge[];
  labels: Label[];
}

const COL = {
  stages: { x: 16, w: 168 },
  tasks: { x: 224, w: 132 },
  chains: { x: 396, w: 250 },
  results: { x: 686, w: 132 },
  ingestion: { x: 858, w: 176 },
  matching: { x: 1074, w: 176 },
  search: { x: 1290, w: 176 },
};
export const WIDTH = 1482;
const TOP = 56;
const STAGE_H = 118;
const QUEUE_H = 72;
const CHAIN_H = 36;
const CHAIN_GAP = 8;

const COUNTRY_NAMES: Record<string, string> = { UA: 'Україна', DE: 'Німеччина' };
export const countryName = (code: string) => COUNTRY_NAMES[code] ?? code;
const SOURCE_NAMES = { site: 'сайт мережі', 'open-prices': 'Open Prices' } as const;

const BUSY_CHAIN = new Set(['running', 'queued', 'stalled']);
const BUSY_STAGE = new Set(['running', 'retrying']);

export function stageBusy(stage: PipelineStageDto | undefined): boolean {
  return stage !== undefined && BUSY_STAGE.has(stage.status);
}

export function layoutPipeline(data: PipelineDto): Layout {
  const boxes = new Map<NodeKey, Box>();
  const labels: Label[] = [];

  // Мережі: країна → джерело → мережі (порядок з API)
  let y = TOP;
  const byCountry = new Map<string, PipelineChainDto[]>();
  for (const chain of data.chains) {
    byCountry.set(chain.countryCode, [...(byCountry.get(chain.countryCode) ?? []), chain]);
  }
  for (const [country, chains] of byCountry) {
    labels.push({ x: COL.chains.x, y: y + 14, text: countryName(country), kind: 'group' });
    y += 22;
    for (const source of ['site', 'open-prices'] as const) {
      const group = chains.filter((chain) => chain.source === source);
      if (group.length === 0) continue;
      labels.push({ x: COL.chains.x + 8, y: y + 12, text: SOURCE_NAMES[source], kind: 'source' });
      y += 18;
      for (const chain of group) {
        boxes.set(`chain:${chain.slug}`, { x: COL.chains.x, y, w: COL.chains.w, h: CHAIN_H });
        y += CHAIN_H + CHAIN_GAP;
      }
    }
    y += 8;
  }
  const chainsBottom = Math.max(y, TOP + 200);
  // Головний ряд — посередині колонки мереж
  const cy = Math.round((TOP + chainsBottom) / 2);

  const stageBox = (col: { x: number; w: number }, top = cy - STAGE_H / 2): Box => ({
    x: col.x,
    y: top,
    w: col.w,
    h: STAGE_H,
  });
  const queueBox = (col: { x: number; w: number }, top = cy - QUEUE_H / 2): Box => ({
    x: col.x,
    y: top,
    w: col.w,
    h: QUEUE_H,
  });

  boxes.set('stage:scheduler', stageBox(COL.stages, Math.max(TOP, cy - STAGE_H / 2)));
  const scheduler = boxes.get('stage:scheduler')!;
  boxes.set('stage:maintenance', stageBox(COL.stages, scheduler.y + STAGE_H + 28));
  boxes.set('stage:rates', stageBox(COL.stages, scheduler.y + 2 * (STAGE_H + 28)));
  boxes.set('queue:tasks', queueBox(COL.tasks, scheduler.y + STAGE_H / 2 - QUEUE_H / 2));
  boxes.set('queue:results', queueBox(COL.results));
  boxes.set('queue:dead', queueBox(COL.results, cy + STAGE_H / 2 + 40));
  boxes.set('stage:ingestion', stageBox(COL.ingestion));
  boxes.set('stage:matching', stageBox(COL.matching));
  boxes.set(
    'queue:matchingRequests',
    queueBox({ x: COL.matching.x + 22, w: COL.matching.w - 44 }, cy - STAGE_H / 2 - 40 - QUEUE_H),
  );
  boxes.set('stage:search', stageBox(COL.search));

  labels.push(
    { x: COL.stages.x, y: 24, text: 'Запуск', kind: 'column' },
    { x: COL.tasks.x, y: 24, text: 'Черга завдань', kind: 'column' },
    { x: COL.chains.x, y: 24, text: 'Парсер (Rust): мережі', kind: 'column' },
    { x: COL.results.x, y: 24, text: 'Черга товарів', kind: 'column' },
    { x: COL.ingestion.x, y: 24, text: 'Воркер', kind: 'column' },
  );

  const stage = (name: string) => data.stages.find((s) => s.stage === name);
  const edges: Edge[] = [];
  const link = (from: NodeKey, to: NodeKey, active: boolean, tone: Edge['tone'] = 'flow') => {
    const a = boxes.get(from);
    const b = boxes.get(to);
    if (!a || !b) return;
    edges.push({ from, to, d: curve(a, b), active, tone });
  };

  const tasks = data.queues?.tasks ?? 0;
  link('stage:scheduler', 'queue:tasks', tasks > 0);
  for (const chain of data.chains) {
    const key: NodeKey = `chain:${chain.slug}`;
    const busy = BUSY_CHAIN.has(chain.state);
    link('queue:tasks', key, busy && chain.state !== 'stalled');
    link(key, 'queue:results', chain.state === 'running');
  }
  link('queue:results', 'stage:ingestion', stageBusy(stage('ingestion')));
  link('stage:ingestion', 'stage:matching', stageBusy(stage('matching')));
  link('queue:matchingRequests', 'stage:matching', (data.queues?.matchingRequests ?? 0) > 0);
  link('stage:matching', 'stage:search', stageBusy(stage('search')));
  link('stage:ingestion', 'queue:dead', false, 'error');

  const bottom = Math.max(chainsBottom, boxes.get('stage:rates')!.y + STAGE_H, boxes.get('queue:dead')!.y + QUEUE_H);
  return { width: WIDTH, height: bottom + 24, boxes, edges, labels };
}

/** Плавна крива між сторонами вузлів: праворуч → ліворуч, або згори вниз, якщо вузли один над одним */
function curve(a: Box, b: Box): string {
  const overlap = a.x < b.x + b.w && b.x < a.x + a.w;
  if (overlap) {
    const down = b.y > a.y;
    const x1 = a.x + a.w / 2;
    const y1 = down ? a.y + a.h : a.y;
    const x2 = b.x + b.w / 2;
    const y2 = down ? b.y : b.y + b.h;
    const my = (y1 + y2) / 2;
    return `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
  }
  if (b.x + b.w <= a.x) {
    // Назад (запис → dead-letter під чергою): з нижнього краю до правого
    const x1 = a.x + a.w / 2;
    const y1 = a.y + a.h;
    const x2 = b.x + b.w;
    const y2 = b.y + b.h / 2;
    return `M${x1},${y1} C${x1},${y2} ${x1},${y2} ${x2},${y2}`;
  }
  const x1 = a.x + a.w;
  const y1 = a.y + a.h / 2;
  const x2 = b.x;
  const y2 = b.y + b.h / 2;
  const mx = (x1 + x2) / 2;
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
}

/**
 * Частка обходу мережі: від попереднього вдалого обходу (API), а для першого обходу —
 * з живого прогресу парсера: пройдені категорії плюс частка поточної.
 */
export function chainFraction(chain: PipelineChainDto): number | null {
  if (chain.run?.fraction != null) return chain.run.fraction;
  const p = chain.progress;
  if (!p || p.categories <= 0) return null;
  const inCategory = p.lastPage ? Math.min(p.page / p.lastPage, 1) : 0;
  return Math.min((p.categoryIndex - 1 + inCategory) / p.categories, 0.99);
}

/** Помилки, свіжіші за добу від часу знімка, — «гарячі» (червоні); старші — історія */
export function freshErrors(stage: PipelineStageDto, generatedAt: string): number {
  const since = Date.parse(generatedAt) - 24 * 60 * 60 * 1000;
  return stage.errors.filter((error) => Date.parse(error.at) >= since).length;
}

export const STAGE_TITLES: Record<string, string> = {
  scheduler: 'Планувальник',
  ingestion: 'Запис карток',
  matching: 'Зіставлення',
  search: 'Пошуковий індекс',
  maintenance: 'Обслуговування',
  rates: 'Курси валют',
};

export const STAGE_ABOUT: Record<string, string> = {
  scheduler:
    'Щохвилини перевіряє розклад і ставить обходи мереж у чергу scraper:tasks. Обходи з адмінки йдуть тією самою чергою.',
  ingestion:
    'Читає товари з scraper:results пакетами по 100, записує картки й історію цін (лише зміни). Невдалі після 10 спроб — у scraper:results:dead.',
  matching:
    'Пакетне зіставлення нових карток з каталогом: штрихкод → схожість назви → модерація → нове фасування або товар. Запускається після кожного обходу й на запит з адмінки.',
  search: 'Після кожного пакета зіставлення переносить каталог у Meilisearch. Без Meilisearch пошук іде через SQL.',
  maintenance:
    'Раз на 10 хв: знімає запуски без heartbeat парсера, закінчені акції, старі події й сесії, надсилає сповіщення за підписками.',
  rates:
    'Курси ЄЦБ і НБУ в Redis, не частіше ніж раз на 6 год. Ціни ніколи не конвертуються в базі — курси лише для показу.',
};

export const QUEUE_INFO: Record<QueueKey, { title: string; key: string; about: string }> = {
  tasks: {
    title: 'Завдання парсера',
    key: 'scraper:tasks',
    about: 'Обходи, що чекають Rust-парсера. Різні сайти парсер обходить одночасно, один сайт — по одному запиту.',
  },
  results: {
    title: 'Товари для запису',
    key: 'scraper:results',
    about:
      'Товари й події запусків від парсера. Воркер забирає їх у scraper:results:processing і видаляє лише після запису в БД.',
  },
  dead: {
    title: 'Не оброблено',
    key: 'scraper:results:dead',
    about:
      'Некоректні повідомлення й ті, що не записались за 10 спроб. Повернути: LMOVE scraper:results:dead scraper:results RIGHT LEFT.',
  },
  matchingRequests: {
    title: 'Запити зіставлення',
    key: 'matching:requests',
    about: 'Кнопка «Зіставити» й рішення модератора просять воркер про новий пакет.',
  },
};

export const STAGE_STATUS: Record<string, { label: string; color: string }> = {
  idle: { label: 'очікує', color: '#64748b' },
  running: { label: 'працює', color: '#2563eb' },
  retrying: { label: 'повторює', color: '#d97706' },
  error: { label: 'помилка', color: '#dc2626' },
  offline: { label: 'воркер не запущений', color: '#94a3b8' },
};

export const CHAIN_STATE: Record<string, { label: string; color: string }> = {
  running: { label: 'обхід', color: '#2563eb' },
  stalled: { label: 'немає heartbeat', color: '#ea580c' },
  queued: { label: 'у черзі', color: '#7c3aed' },
  idle: { label: 'готово', color: '#16a34a' },
  warning: { label: 'частково', color: '#d97706' },
  error: { label: 'збій', color: '#dc2626' },
  disabled: { label: 'вимкнено', color: '#cbd5e1' },
};

/** Чи варто опитувати часто: щось у роботі або в черзі */
export function pipelineBusy(data: PipelineDto): boolean {
  const q = data.queues;
  return (
    data.stages.some(stageBusy) ||
    data.chains.some((chain) => BUSY_CHAIN.has(chain.state)) ||
    (q !== null && q.tasks + q.results + q.resultsProcessing + q.matchingRequests > 0)
  );
}

/** Видима частина схеми в координатах SVG (viewBox) */
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Масштаб: 1 — уся схема, більше — ближче */
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 6;

export const fullView = (width: number, height: number): View => ({ x: 0, y: 0, w: width, h: height });

export const zoomOf = (view: View, full: View): number => full.w / view.w;

/** Масштаб у межах і схема не виїжджає за край: пропорції завжди як у всієї схеми */
export function clampView(view: View, full: View): View {
  const zoom = Math.min(Math.max(zoomOf(view, full), MIN_ZOOM), MAX_ZOOM);
  const w = full.w / zoom;
  const h = full.h / zoom;
  return {
    x: Math.min(Math.max(view.x, full.x), full.x + full.w - w),
    y: Math.min(Math.max(view.y, full.y), full.y + full.h - h),
    w,
    h,
  };
}

/** Змінити масштаб у factor разів так, щоб точка (px, py) лишилась під курсором */
export function zoomAt(view: View, full: View, factor: number, px: number, py: number): View {
  const zoom = Math.min(Math.max(zoomOf(view, full) * factor, MIN_ZOOM), MAX_ZOOM);
  const w = full.w / zoom;
  const h = full.h / zoom;
  const rx = (px - view.x) / view.w;
  const ry = (py - view.y) / view.h;
  return clampView({ x: px - rx * w, y: py - ry * h, w, h }, full);
}

/** Пересунути на dx, dy одиниць SVG (перетягування: рух миші в протилежний бік) */
export function panBy(view: View, full: View, dx: number, dy: number): View {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, full);
}
