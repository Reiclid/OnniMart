/**
 * Чисті правила схеми конвеєра (/admin/pipeline): стан мережі, джерело даних і вигляд стадії.
 */
import type {
  PipelineStage,
  ScraperProgress,
  StageState,
} from '@repo/contracts';
import type {
  ChainSource,
  ChainState,
  PipelineStageDto,
  ScraperProgressDto,
} from './dto/pipeline.dto';

/**
 * Мережі, які беремо з відкритої бази Open Prices, а не з сайту. Ознака в slug: `*-prices`
 * (звичайні ціни Kaufland, PENNY, NORMA); Lidl — виняток, у нього немає онлайн-каталогу.
 * shortcut: константа, а не колонка store_chains.source — поки виняток один.
 */
const OPEN_PRICES_CHAINS = new Set(['lidl-de']);

export function sourceOf(slug: string): ChainSource {
  return slug.endsWith('-prices') || OPEN_PRICES_CHAINS.has(slug)
    ? 'open-prices'
    : 'site';
}

export function chainState(
  scrapeEnabled: boolean,
  run: { status: string } | null,
  heartbeat: boolean,
): ChainState {
  // Запуск, що вже йде, показуємо, навіть якщо збір мережі тим часом вимкнули
  if (run?.status === 'RUNNING') return heartbeat ? 'running' : 'stalled';
  if (run?.status === 'QUEUED') return 'queued';
  if (!scrapeEnabled) return 'disabled';
  if (run?.status === 'FAILED') return 'error';
  if (run?.status === 'PARTIAL') return 'warning';
  return 'idle';
}

/**
 * Стан стадії для API. Воркер не запущений → offline: у Redis могла лишитись «running»
 * від процесу, що впав. Запис карток не знає свого «усього» — це те, що ще в черзі.
 */
export function stageView(
  stage: PipelineStage,
  state: StageState | null,
  workerAlive: boolean,
  queued = 0,
): PipelineStageDto {
  const status = !workerAlive ? 'offline' : (state?.status ?? 'idle');
  const busy = status === 'running' || status === 'retrying';
  const done = busy ? (state?.done ?? null) : null;
  let total = busy ? (state?.total ?? null) : null;
  if (busy && total === null && done !== null && stage === 'ingestion')
    total = done + queued;
  return {
    stage,
    status,
    phase: busy ? (state?.phase ?? null) : null,
    done,
    total,
    fraction:
      done !== null && total !== null && total > 0
        ? Math.min(done / total, 1)
        : null,
    rate: busy ? (state?.rate ?? null) : null,
    startedAt: state?.startedAt ?? null,
    finishedAt: state?.finishedAt ?? null,
    updatedAt: state?.updatedAt ?? null,
    summary: state?.summary ?? null,
    errors: state?.errors ?? [],
  };
}

export function progressDto(p: ScraperProgress): ScraperProgressDto {
  return {
    pages: p.pages,
    items: p.items,
    category: p.category,
    categoryIndex: p.category_index,
    categories: p.categories,
    page: p.page,
    lastPage: p.last_page,
    at: p.at,
  };
}
