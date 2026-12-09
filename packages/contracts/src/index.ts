/**
 * Контракти черг Redis. Це єдине джерело правди для TypeScript-сторони;
 * Rust-сторона — apps/scraper/src/model.rs (поля — snake_case, як у serde).
 * Зразки повідомлень, які генерує парсер, — packages/contracts/fixtures.
 */

/** Завдання для Rust-парсера (API → scraper) */
export const SCRAPER_TASKS_QUEUE = 'scraper:tasks';
/** Завдання, яке Rust-воркер зараз виконує */
export const SCRAPER_TASKS_PROCESSING = 'scraper:tasks:processing';
/** run_id поточного запуску з TTL 900 с; оновлюється з кожним товаром */
export const SCRAPER_HEARTBEAT_KEY = 'scraper:heartbeat';
/** Ознака життя одного запуску: обходи різних сайтів ідуть одночасно */
export const scraperRunHeartbeatKey = (runId: string) =>
  `${SCRAPER_HEARTBEAT_KEY}:${runId}`;
/**
 * Де зараз обхід (JSON ScraperProgress, TTL 900 с): парсер оновлює після кожної сторінки.
 * Rust-сторона — PROGRESS_KEY і PageProgress в apps/scraper/src/model.rs
 */
export const SCRAPER_PROGRESS_KEY = 'scraper:progress';
export const scraperRunProgressKey = (runId: string) =>
  `${SCRAPER_PROGRESS_KEY}:${runId}`;
/** Товари та події запуску (scraper → воркер). Один список, щоб run_finished ішов після товарів */
export const SCRAPER_RESULTS_QUEUE = 'scraper:results';
/** Повідомлення, яке воркер зараз обробляє; видаляється лише після запису в БД */
export const SCRAPER_RESULTS_PROCESSING = 'scraper:results:processing';
/**
 * Повідомлення, які не вдалося обробити (некоректні або після MAX спроб).
 * Повернути в чергу: redis-cli LMOVE scraper:results:dead scraper:results RIGHT LEFT
 */
export const SCRAPER_RESULTS_DEAD = 'scraper:results:dead';
/** Замок єдиного воркера (id процесу, TTL 60 с): другий екземпляр не стартує */
export const WORKER_LOCK_KEY = 'worker:lock';
/** Ознака життя воркера (ISO-час, TTL 60 с) — для GET /api/v1/health */
export const WORKER_HEARTBEAT_KEY = 'worker:heartbeat';
/** Запити на пакетне зіставлення (API → воркер) */
export const MATCHING_REQUESTS_QUEUE = 'matching:requests';
/** Стан зіставлення, який воркер публікує для API (JSON MatchingState) */
export const MATCHING_STATE_KEY = 'matching:state';
/** Докази для слів варіацій, які воркер вивчив останнім (JSON VariationsSnapshot) — для /admin/variations */
export const MATCHING_VARIATIONS_KEY = 'matching:variations';

export interface ScraperTask {
  /** ScrapeRun.id */
  run_id: string;
  /** StoreChain.slug */
  store: string;
  /** Не більше N сторінок на категорію; null — усі */
  max_pages: number | null;
  crawl_delay_ms: number;
  created_at: string;
}

/** Товар зі сторінки мережі (ScrapedProduct + kind/run_id у Rust) */
export interface ScrapedProductMessage {
  kind?: 'product';
  /** ScrapeRun.id, якщо запуск створено через API */
  run_id?: string | null;
  /** StoreChain.slug: "silpo", "novus", "aldi-sued" */
  store: string;
  /** ID товару на сайті мережі */
  external: string;
  name: string;
  /** Ціна, яку платить покупець, в основних одиницях валюти */
  price: number;
  /** Закреслена ціна до знижки */
  old_price?: number | null;
  image_url?: string | null;
  /** Час збору, ISO 8601 (історична назва поля) */
  scraper_at: string;
  url?: string | null;
  brand?: string | null;
  category?: string | null;
  /** Штрихкоди зі сторінки, як є (нормалізує воркер) */
  barcodes?: string[];
  in_stock?: boolean;
  /** "шт" або "кг" (ваговий товар, ціна за 1 кг) */
  price_unit?: string | null;
  /** Фасування, як його показує сайт: "0,5л", "500 g" */
  size?: string | null;
  promo_label?: string | null;
  /** Дата закінчення акції, YYYY-MM-DD */
  promo_ends_at?: string | null;
}

export type RunEventKind = 'run_started' | 'run_finished' | 'run_failed';

/** Подія життєвого циклу запуску парсера */
export interface RunEventMessage {
  kind: RunEventKind;
  run_id?: string | null;
  store: string;
  pages_fetched: number;
  items_seen: number;
  error?: string | null;
  at: string;
}

export type ScraperMessage = ScrapedProductMessage | RunEventMessage;

export function isRunEvent(
  message: ScraperMessage,
): message is RunEventMessage {
  return typeof message.kind === 'string' && message.kind.startsWith('run_');
}

export type ParseResult =
  { ok: true; message: ScraperMessage } | { ok: false; error: string };

const RUN_KINDS = new Set(['run_started', 'run_finished', 'run_failed']);

/** Розбирає і перевіряє повідомлення з scraper:results — межа довіри воркера */
export function parseScraperMessage(raw: string): ParseResult {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'не JSON' };
  }
  if (!isObject(value)) return { ok: false, error: 'не обʼєкт' };
  const error =
    typeof value.kind === 'string' && value.kind.startsWith('run_')
      ? runEventError(value)
      : productError(value);
  return error
    ? { ok: false, error }
    : { ok: true, message: value as unknown as ScraperMessage };
}

function runEventError(v: Record<string, unknown>): string | null {
  if (!RUN_KINDS.has(v.kind as string))
    return `невідомий kind ${String(v.kind)}`;
  if (!isText(v.store)) return 'store';
  if (!isCount(v.pages_fetched) || !isCount(v.items_seen)) return 'лічильники';
  if (!isOptional(v.run_id, isText) || !isOptional(v.error, isString))
    return 'run_id/error';
  if (!isString(v.at)) return 'at';
  return null;
}

function productError(v: Record<string, unknown>): string | null {
  if (v.kind !== undefined && v.kind !== 'product')
    return `невідомий kind ${String(v.kind)}`;
  if (!isText(v.store)) return 'store';
  if (!isText(v.external)) return 'external';
  if (!isText(v.name)) return 'name';
  if (!isPrice(v.price)) return 'price';
  if (!isOptional(v.old_price, isPrice)) return 'old_price';
  if (!isString(v.scraper_at)) return 'scraper_at';
  if (
    v.barcodes !== undefined &&
    !(Array.isArray(v.barcodes) && v.barcodes.every(isString))
  )
    return 'barcodes';
  if (v.in_stock !== undefined && typeof v.in_stock !== 'boolean')
    return 'in_stock';
  for (const key of [
    'run_id',
    'image_url',
    'url',
    'brand',
    'category',
    'price_unit',
    'size',
    'promo_label',
    'promo_ends_at',
  ]) {
    if (!isOptional(v[key], isString)) return key;
  }
  return null;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isString(v: unknown): v is string {
  return typeof v === 'string';
}
function isText(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}
function isCount(v: unknown): boolean {
  return Number.isInteger(v) && (v as number) >= 0;
}
function isPrice(v: unknown): boolean {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1_000_000;
}
function isOptional(v: unknown, check: (v: unknown) => boolean): boolean {
  return v === undefined || v === null || check(v);
}

/** Звіт одного пакетного зіставлення */
export interface MatchReport {
  startedAt: string;
  finishedAt: string;
  /** Скільки незіставлених карток розглянуто */
  processed: number;
  byBarcode: number;
  fuzzy: number;
  /** Відправлено на модерацію */
  review: number;
  /** Додано як нове фасування наявного товару */
  newVariants: number;
  newProducts: number;
  /** Картку тим часом зіставив хтось інший */
  skipped: number;
  /** Помилки окремих карток (деталі — у лозі воркера) */
  failed: number;
}

/** Те, що воркер кладе в MATCHING_VARIATIONS_KEY: усі слова з контрастом, вивчені й ні */
export interface VariationsSnapshot {
  builtAt: string;
  /** Пороги навчання на момент підрахунку */
  minContrast: number;
  minWeight: number;
  words: { word: string; contrast: number; noise: number; weight: number }[];
}

/** Те, що воркер кладе в MATCHING_STATE_KEY */
export interface MatchingState {
  running: boolean;
  lastReport: MatchReport | null;
  updatedAt: string;
}

/**
 * Стан стадій конвеєра для /admin/pipeline: Redis-хеш, поле — стадія, значення — JSON StageState.
 * Пише лише воркер (StageReporter), читає API. Без TTL: чи живий воркер, видно з worker:heartbeat.
 */
export const PIPELINE_STAGES_KEY = 'pipeline:stages';

export const PIPELINE_STAGES = [
  'ingestion',
  'matching',
  'search',
  'scheduler',
  'maintenance',
  'rates',
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const STAGE_STATUSES = ['idle', 'running', 'retrying', 'error'] as const;
export type StageStatus = (typeof STAGE_STATUSES)[number];

/** Остання помилка стадії; однакові підряд згортаються в repeat */
export interface StageError {
  at: string;
  message: string;
  repeat: number;
}

export interface StageState {
  status: StageStatus;
  /** Що саме стадія робить зараз ("Рішення", "Вивантаження в індекс") */
  phase: string | null;
  /** Зроблено в поточній фазі */
  done: number | null;
  /** Усього в поточній фазі, якщо відомо */
  total: number | null;
  /** Одиниць за секунду в поточній фазі */
  rate: number | null;
  startedAt: string | null;
  finishedAt: string | null;
  updatedAt: string;
  /** Підсумок останнього проходу */
  summary: string | null;
  /** До MAX_STAGE_ERRORS останніх, новіші першими */
  errors: StageError[];
}

export const MAX_STAGE_ERRORS = 5;

/** Розбирає значення поля pipeline:stages; null — немає або зіпсоване */
export function parseStageState(
  raw: string | null | undefined,
): StageState | null {
  if (!raw) return null;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(v)) return null;
  if (!(STAGE_STATUSES as readonly string[]).includes(v.status as string))
    return null;
  if (!isString(v.updatedAt) || !Array.isArray(v.errors)) return null;
  const nullableNumber = (x: unknown) =>
    typeof x === 'number' && Number.isFinite(x) ? x : null;
  const nullableString = (x: unknown) => (isString(x) ? x : null);
  return {
    status: v.status as StageStatus,
    phase: nullableString(v.phase),
    done: nullableNumber(v.done),
    total: nullableNumber(v.total),
    rate: nullableNumber(v.rate),
    startedAt: nullableString(v.startedAt),
    finishedAt: nullableString(v.finishedAt),
    updatedAt: v.updatedAt,
    summary: nullableString(v.summary),
    errors: v.errors
      .filter(
        (e): e is StageError =>
          isObject(e) &&
          isString(e.at) &&
          isString(e.message) &&
          Number.isInteger(e.repeat),
      )
      .slice(0, MAX_STAGE_ERRORS),
  };
}

/** Де зараз обхід одного запуску (значення scraperRunProgressKey) */
export interface ScraperProgress {
  run_id: string;
  store: string;
  /** Сторінок і товарів від початку запуску */
  pages: number;
  items: number;
  /** Назва поточної категорії */
  category: string;
  /** Номер категорії з 1 */
  category_index: number;
  categories: number;
  /** Сторінка в категорії; 0 — категорії щойно прочитано */
  page: number;
  /** Остання сторінка категорії, якщо сайт її показує */
  last_page: number | null;
  at: string;
}

/** Розбирає значення scraper:progress:<run_id>; null — немає або зіпсоване */
export function parseScraperProgress(
  raw: string | null | undefined,
): ScraperProgress | null {
  if (!raw) return null;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(v)) return null;
  const counts = ['pages', 'items', 'category_index', 'categories', 'page'];
  if (!isText(v.run_id) || !isText(v.store) || !isString(v.category))
    return null;
  if (!counts.every((key) => isCount(v[key])) || !isString(v.at)) return null;
  if (!isOptional(v.last_page, isCount)) return null;
  return {
    run_id: v.run_id,
    store: v.store,
    pages: v.pages as number,
    items: v.items as number,
    category: v.category,
    category_index: v.category_index as number,
    categories: v.categories as number,
    page: v.page as number,
    last_page: (v.last_page as number | null | undefined) ?? null,
    at: v.at,
  };
}
