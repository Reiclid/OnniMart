import { errorText } from '../../../common/errors';
import { StageReporter } from '../../../common/stage-reporter';
import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { SCRAPER_HEARTBEAT_KEY, scraperRunHeartbeatKey } from '@repo/contracts';
import { AlertsChecker } from '../../accounts/alerts.checker';
import { retentionCutoff } from '../../activity/activity';
import { ruleHitsCutoff } from '../../catalog/matching/rule-hits';
import { PrismaService } from '../../../prisma/prisma.service';
import { createRedis } from '../../../redis';
import { IngestionService } from './ingestion.service';
import { dueChains } from './schedule';
import { ScheduleService } from './schedule.service';
import { ScraperService } from './scraper.service';

/** Як часто перевіряти, чи не настав час для наступного обходу (таймер в адмінці — з точністю до хвилини) */
const TICK_EVERY_MS = 60 * 1000;
/** Як часто прибирати: втрачені запуски, акції, сповіщення, старі події й сесії */
const MAINTAIN_EVERY_MS = 10 * 60 * 1000;
/**
 * RUNNING-запуск без heartbeat довше за це вважаємо втраченим (воркер парсера зник).
 * Більше за TTL heartbeat (900 с), який парсер оновлює з кожним товаром.
 */
export const LOST_RUN_MS = 20 * 60 * 1000;
/** Підсумок планувальника на схемі конвеєра, коли розклад вимкнено */
const SCHEDULE_OFF = 'Вимкнено в адмінці';

/**
 * Планувальник збору: раз на intervalHours ставить повний обхід кожної увімкненої мережі
 * в чергу парсера; мережі з scrapeHourUtc (лише акції: Kaufland, PENNY, NORMA) — ще й
 * щодня одразу після цієї години (Kaufland — лише в понеділок і четвер, OFFER_WEEKDAYS).
 * Увімкнення й інтервал змінює адмінка (ScheduleService, Redis `scraper:schedule`); без збережених налаштувань — SCRAPE_SCHEDULE / SCRAPE_INTERVAL_HOURS.
 */
@Injectable()
export class ScrapeScheduler
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(ScrapeScheduler.name);
  private readonly redis = createRedis();
  private timers: NodeJS.Timeout[] = [];
  /** Останній підсумок планувальника: однаковий щохвилини не переписуємо */
  private lastSummary: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly scraper: ScraperService,
    private readonly ingestion: IngestionService,
    private readonly alerts: AlertsChecker,
    private readonly schedule: ScheduleService,
    @Optional() private readonly stages?: StageReporter,
  ) {}

  onApplicationBootstrap() {
    void this.schedule.settings().then(
      (settings) =>
        this.logger.log(
          settings.enabled
            ? `Планувальник: повний обхід кожні ${settings.intervalHours} год`
            : 'Планувальник вимкнено (увімкніть в адмінці); завислі запуски все одно знімаються',
        ),
      (error) => this.logger.error(`Розклад: ${errorText(error)}`),
    );
    this.timers = [
      setInterval(() => void this.maintain(), MAINTAIN_EVERY_MS),
      setInterval(() => void this.tick(), TICK_EVERY_MS),
    ];
    void this.maintain().then(() => this.tick());
  }

  onModuleDestroy() {
    this.timers.forEach(clearInterval);
    this.redis.disconnect();
  }

  /** Кожні 10 хв: зняти втрачені запуски й акції, що закінчились, сповіщення за підписками, події старші за 180 днів і прострочені сесії */
  async maintain(now = new Date()): Promise<void> {
    this.stages?.start('maintenance', 'Втрачені запуски');
    const lost = await this.reapLostRuns(now);
    const step = async (phase: string, work: () => Promise<unknown>) => {
      this.stages?.phase('maintenance', phase);
      await work().catch((error) => {
        this.logger.error(`${phase}: ${errorText(error)}`);
        this.stages?.warn('maintenance', `${phase}: ${errorText(error)}`);
      });
    };
    await step('Закінчення акцій', () => this.ingestion.expirePromos(now));
    await step('Сповіщення за підписками', () => this.alerts.check());
    await step('Видалення старих подій', () =>
      this.prisma.event.deleteMany({
        where: { createdAt: { lt: retentionCutoff(now) } },
      }),
    );
    // Прострочені сесії (вхід інакше чистить лише сесії того, хто знову увійшов)
    await step('Видалення сесій', () =>
      this.prisma.session.deleteMany({ where: { expiresAt: { lte: now } } }),
    );
    await step('Видалення спрацювань правил', () =>
      this.prisma.matchRuleHit.deleteMany({
        where: { createdAt: { lt: ruleHitsCutoff(now) } },
      }),
    );
    this.stages?.finish(
      'maintenance',
      lost.length > 0
        ? `Знято втрачених запусків: ${lost.length}`
        : 'Усе чисто',
    );
  }

  /** RUNNING-запуски без heartbeat парсера → FAILED, щоб не висіли й не блокували мережу */
  async reapLostRuns(now = new Date()): Promise<string[]> {
    try {
      const runs = await this.prisma.scrapeRun.findMany({
        where: {
          status: 'RUNNING',
          startedAt: { lt: new Date(now.getTime() - LOST_RUN_MS) },
        },
        select: { id: true },
      });
      if (runs.length === 0) return [];
      // Спільний ключ лишаємо для образу парсера без ключів на запуск
      const latest = await this.redis.get(SCRAPER_HEARTBEAT_KEY);
      const beats = await Promise.all(
        runs.map((r) => this.redis.exists(scraperRunHeartbeatKey(r.id))),
      );
      const lost = runs
        .filter((r, i) => r.id !== latest && beats[i] === 0)
        .map((r) => r.id);
      if (lost.length === 0) return [];
      await this.prisma.scrapeRun.updateMany({
        where: { id: { in: lost }, status: 'RUNNING' },
        data: {
          status: 'FAILED',
          finishedAt: now,
          error: 'Воркер парсера не подає ознак життя (heartbeat)',
        },
      });
      this.logger.warn(`Втрачені запуски → FAILED: ${lost.join(', ')}`);
      return lost;
    } catch (error) {
      this.logger.error(`Перевірка завислих запусків: ${errorText(error)}`);
      this.stages?.warn(
        'maintenance',
        `Перевірка завислих запусків: ${errorText(error)}`,
      );
      return [];
    }
  }

  /** Щохвилини: поставити в чергу мережі, яким за розкладом пора */
  async tick(now = new Date()): Promise<string[]> {
    try {
      const settings = await this.schedule.settings();
      if (!settings.enabled) {
        this.report(SCHEDULE_OFF);
        return [];
      }
      const due = dueChains(
        await this.schedule.chains(settings),
        now,
        settings.intervalHours * 60 * 60 * 1000,
        settings,
      );
      for (const slug of due) {
        await this.scraper.triggerScrape(slug, undefined, 'cron');
      }
      if (due.length > 0) {
        this.logger.log(`Заплановано обхід: ${due.join(', ')}`);
        this.report(`Поставлено в чергу: ${due.join(', ')}`, true);
      } else if (
        this.lastSummary === null ||
        this.lastSummary === SCHEDULE_OFF
      ) {
        this.report(`Чекає на розклад (кожні ${settings.intervalHours} год)`);
      }
      return due;
    } catch (error) {
      this.logger.error(`Планувальник: ${errorText(error)}`);
      this.lastSummary = null;
      this.stages?.failed('scheduler', errorText(error));
      return [];
    }
  }

  /** Підсумок для схеми конвеєра: лише коли змінився або щось поставлено в чергу */
  private report(summary: string, always = false) {
    if (!always && summary === this.lastSummary) return;
    this.lastSummary = summary;
    this.stages?.finish('scheduler', summary);
  }
}
