import { Injectable, OnModuleDestroy } from '@nestjs/common';
import {
  MATCHING_REQUESTS_QUEUE,
  parseScraperProgress,
  parseStageState,
  PIPELINE_STAGES,
  PIPELINE_STAGES_KEY,
  SCRAPER_HEARTBEAT_KEY,
  SCRAPER_RESULTS_DEAD,
  SCRAPER_RESULTS_PROCESSING,
  SCRAPER_RESULTS_QUEUE,
  SCRAPER_TASKS_PROCESSING,
  SCRAPER_TASKS_QUEUE,
  scraperRunHeartbeatKey,
  scraperRunProgressKey,
  WORKER_HEARTBEAT_KEY,
} from '@repo/contracts';
import { PrismaService } from '../../prisma/prisma.service';
import { createRedis } from '../../redis';
import { runProgress } from './progress';
import { ttlCached } from '../../common/ttl-cache';
import { MonitoringService, toRunDto } from './monitoring.service';
import { chainState, progressDto, sourceOf, stageView } from './pipeline';
import {
  PipelineChainDto,
  PipelineDto,
  ScraperProgressDto,
} from './dto/pipeline.dto';

/** Схему опитують кілька вкладок раз на 3 с — відповідь ділять */
const SNAPSHOT_TTL_MS = 3000;
/** Список мереж змінюється рідко */
const CHAINS_TTL_MS = 30_000;

/** Що зараз робить система: черги Redis, стадії воркера й останні запуски кожної мережі */
@Injectable()
export class PipelineService implements OnModuleDestroy {
  // Як і health: відповідати швидко, а не чекати перепідключення Redis
  private readonly redis = createRedis({
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
  });

  private readonly chains = ttlCached(CHAINS_TTL_MS, () =>
    this.prisma.storeChain.findMany({
      where: { status: { in: ['ACTIVE', 'PAUSED'] } },
      orderBy: [{ countryCode: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        slug: true,
        name: true,
        countryCode: true,
        scrapeEnabled: true,
      },
    }),
  );

  readonly snapshot = ttlCached(SNAPSHOT_TTL_MS, () => this.load());

  constructor(
    private readonly prisma: PrismaService,
    private readonly monitoring: MonitoringService,
  ) {}

  onModuleDestroy() {
    this.redis.disconnect();
  }

  private async load(): Promise<PipelineDto> {
    const now = new Date();
    const [chains, runs, redis] = await Promise.all([
      this.chains(),
      this.prisma.scrapeRun.findMany({
        distinct: ['chainId'],
        orderBy: { startedAt: 'desc' },
        include: { chain: { select: { slug: true, name: true } } },
      }),
      this.redisState(),
    ]);
    const runByChain = new Map(runs.map((run) => [run.chainId, run]));
    const running = runs.filter((run) => run.status === 'RUNNING');
    const [beats, progress] = await Promise.all([
      this.heartbeats(running.map((run) => run.id)),
      this.progress(running.map((run) => run.id)),
    ]);

    const chainDtos = await Promise.all(
      chains.map(async (chain): Promise<PipelineChainDto> => {
        const run = runByChain.get(chain.id) ?? null;
        const heartbeat = run ? beats.has(run.id) : false;
        return {
          slug: chain.slug,
          name: chain.name,
          countryCode: chain.countryCode,
          source: sourceOf(chain.slug),
          scrapeEnabled: chain.scrapeEnabled,
          state: chainState(chain.scrapeEnabled, run, heartbeat),
          run: run
            ? {
                ...toRunDto(run),
                ...(run.status === 'RUNNING'
                  ? runProgress(
                      run,
                      await this.monitoring.previousRun(run),
                      now,
                    )
                  : {}),
              }
            : null,
          progress: run ? (progress.get(run.id) ?? null) : null,
        };
      }),
    );

    const alive = Boolean(redis?.heartbeat);
    const queued = redis
      ? redis.queues.results + redis.queues.resultsProcessing
      : 0;
    return {
      generatedAt: now.toISOString(),
      worker: { alive, heartbeatAt: redis?.heartbeat ?? null },
      queues: redis?.queues ?? null,
      stages: PIPELINE_STAGES.map((stage) =>
        stageView(
          stage,
          parseStageState(redis?.stages[stage]),
          alive,
          stage === 'ingestion' ? queued : 0,
        ),
      ),
      chains: chainDtos,
    };
  }

  /** Redis недоступний → null: схема покаже мережі з БД, а черги й стадії — як невідомі */
  private async redisState() {
    try {
      const [
        tasks,
        tasksProcessing,
        results,
        resultsProcessing,
        dead,
        matchingRequests,
        heartbeat,
        stages,
      ] = await Promise.all([
        this.redis.llen(SCRAPER_TASKS_QUEUE),
        this.redis.llen(SCRAPER_TASKS_PROCESSING),
        this.redis.llen(SCRAPER_RESULTS_QUEUE),
        this.redis.llen(SCRAPER_RESULTS_PROCESSING),
        this.redis.llen(SCRAPER_RESULTS_DEAD),
        this.redis.llen(MATCHING_REQUESTS_QUEUE),
        this.redis.get(WORKER_HEARTBEAT_KEY),
        this.redis.hgetall(PIPELINE_STAGES_KEY),
      ]);
      return {
        queues: {
          tasks,
          tasksProcessing,
          results,
          resultsProcessing,
          dead,
          matchingRequests,
        },
        heartbeat,
        stages,
      };
    } catch {
      return null;
    }
  }

  /** Де зараз обходи, що тривають (парсер старішої версії прогресу не пише) */
  private async progress(
    runIds: string[],
  ): Promise<Map<string, ScraperProgressDto>> {
    if (runIds.length === 0) return new Map();
    try {
      const values = await this.redis.mget(runIds.map(scraperRunProgressKey));
      const result = new Map<string, ScraperProgressDto>();
      values.forEach((raw, i) => {
        const parsed = parseScraperProgress(raw);
        if (parsed) result.set(runIds[i], progressDto(parsed));
      });
      return result;
    } catch {
      return new Map();
    }
  }

  /** Запуски, у яких парсер ще подає ознаки життя (як у ScrapeScheduler.reapLostRuns) */
  private async heartbeats(runIds: string[]): Promise<Set<string>> {
    if (runIds.length === 0) return new Set();
    try {
      const [latest, ...beats] = await Promise.all([
        this.redis.get(SCRAPER_HEARTBEAT_KEY),
        ...runIds.map((id) => this.redis.exists(scraperRunHeartbeatKey(id))),
      ]);
      return new Set(runIds.filter((id, i) => id === latest || beats[i] === 1));
    } catch {
      return new Set();
    }
  }
}
