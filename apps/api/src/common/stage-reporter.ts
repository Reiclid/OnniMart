import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import {
  MAX_STAGE_ERRORS,
  parseStageState,
  PIPELINE_STAGES,
  PIPELINE_STAGES_KEY,
  PipelineStage,
  StageState,
} from '@repo/contracts';
import Redis from 'ioredis';
import { createRedis } from '../redis';
import { errorText } from './errors';

/** Прогрес пишеться в Redis не частіше, ніж раз на стільки мс; зміни статусу — одразу */
export const PROGRESS_EVERY_MS = 2000;

const blank = (now: string): StageState => ({
  status: 'idle',
  phase: null,
  done: null,
  total: null,
  rate: null,
  startedAt: null,
  finishedAt: null,
  updatedAt: now,
  summary: null,
  errors: [],
});

/**
 * Що зараз робить кожна стадія воркера — для схеми конвеєра (/admin/pipeline).
 * Лише у WorkerModule; сервіси беруть його через @Optional(), тож в API й тестах його немає.
 * Fire-and-forget: збій Redis не зупиняє роботу, а лише лишає схему застарілою.
 */
@Injectable()
export class StageReporter implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(StageReporter.name);
  private readonly states = new Map<PipelineStage, StageState>();
  /** Коли почалась поточна фаза (мс) — для швидкості */
  private readonly phaseStart = new Map<PipelineStage, number>();
  private readonly lastWrite = new Map<PipelineStage, number>();
  private readonly trailing = new Map<PipelineStage, NodeJS.Timeout>();
  private warned = false;

  /** Поля, а не параметри конструктора: Nest не має що інʼєктувати; тести підміняють їх */
  protected redis: Pick<Redis, 'hset' | 'hgetall' | 'disconnect'> =
    createRedis();
  protected now: () => number = Date.now;

  /**
   * Попередній процес міг упасти посеред роботи: його «running» тепер неправда.
   * Не в onModuleInit: той іде паралельно з WorkerLock, і другий екземпляр воркера
   * встиг би затерти стан живого, перш ніж упасти на замку.
   */
  async onApplicationBootstrap() {
    try {
      const stored = await this.redis.hgetall(PIPELINE_STAGES_KEY);
      for (const stage of PIPELINE_STAGES) {
        const state = parseStageState(stored[stage]);
        if (!state) continue;
        const current = this.states.get(stage);
        if (current) {
          // Стадія вже почала роботу в цьому процесі (хуки стартують одночасно) — лише історія
          current.summary ??= state.summary;
          current.errors = [...current.errors, ...state.errors].slice(
            0,
            MAX_STAGE_ERRORS,
          );
          this.write(stage);
          continue;
        }
        if (state.status === 'running' || state.status === 'retrying') {
          Object.assign(state, {
            status: 'idle',
            phase: null,
            done: null,
            total: null,
            rate: null,
            summary: state.summary ?? 'Перервано перезапуском воркера',
          });
          this.states.set(stage, state);
          this.write(stage);
        } else {
          this.states.set(stage, state);
        }
      }
    } catch (error) {
      this.fail(error);
    }
  }

  onModuleDestroy() {
    this.trailing.forEach(clearTimeout);
    this.redis.disconnect();
  }

  /** Стадія почала прохід: скидає фазу, лічильники й статус помилки */
  start(stage: PipelineStage, phase: string | null = null, total?: number) {
    const now = this.iso();
    this.update(stage, {
      status: 'running',
      startedAt: now,
      finishedAt: null,
      ...this.phaseFields(stage, phase, total),
    });
  }

  /** Нова фаза того самого проходу */
  phase(stage: PipelineStage, phase: string, total?: number) {
    this.update(stage, {
      status: 'running',
      ...this.phaseFields(stage, phase, total),
    });
  }

  /** Лічильник фази; у Redis — не частіше ніж раз на PROGRESS_EVERY_MS */
  progress(stage: PipelineStage, done: number, total?: number) {
    const state = this.state(stage);
    const elapsed =
      (this.now() - (this.phaseStart.get(stage) ?? this.now())) / 1000;
    state.done = done;
    if (total !== undefined) state.total = total;
    state.rate = elapsed >= 1 ? Math.round((done / elapsed) * 10) / 10 : null;
    if (state.status === 'retrying') state.status = 'running';
    state.updatedAt = this.iso();
    this.writeThrottled(stage);
  }

  /** Прохід завершено; summary — що він зробив */
  finish(stage: PipelineStage, summary: string | null = null) {
    this.update(stage, {
      status: 'idle',
      phase: null,
      done: null,
      total: null,
      rate: null,
      finishedAt: this.iso(),
      summary,
    });
  }

  /** Тимчасовий збій, стадія повторить сама */
  retrying(stage: PipelineStage, message: string) {
    this.addError(stage, message);
    this.update(stage, { status: 'retrying' });
  }

  /** Збій минув, а роботи не було: назад у «очікує», підсумок попереднього проходу лишається */
  settle(stage: PipelineStage) {
    if (this.state(stage).status !== 'retrying') return;
    this.update(stage, { status: 'idle', phase: null, rate: null });
  }

  /** Прохід зупинився з помилкою */
  failed(stage: PipelineStage, message: string) {
    this.addError(stage, message);
    this.update(stage, {
      status: 'error',
      phase: null,
      rate: null,
      finishedAt: this.iso(),
    });
  }

  /** Помилка однієї частини (картки, кроку), прохід триває */
  warn(stage: PipelineStage, message: string) {
    this.addError(stage, message);
    this.update(stage, {});
  }

  private phaseFields(
    stage: PipelineStage,
    phase: string | null,
    total?: number,
  ): Partial<StageState> {
    this.phaseStart.set(stage, this.now());
    return {
      phase,
      done: total === undefined ? null : 0,
      total: total ?? null,
      rate: null,
    };
  }

  private addError(stage: PipelineStage, message: string) {
    const errors = this.state(stage).errors;
    const at = this.iso();
    // errorText додає стек: на схемі досить першого рядка, стек — у лозі воркера
    const text = message.split('\n', 1)[0].slice(0, 500);
    if (errors[0]?.message === text) {
      errors[0] = { at, message: text, repeat: errors[0].repeat + 1 };
    } else {
      errors.unshift({ at, message: text, repeat: 1 });
      errors.length = Math.min(errors.length, MAX_STAGE_ERRORS);
    }
  }

  private update(stage: PipelineStage, patch: Partial<StageState>) {
    Object.assign(this.state(stage), patch, { updatedAt: this.iso() });
    this.write(stage);
  }

  private state(stage: PipelineStage): StageState {
    let state = this.states.get(stage);
    if (!state) {
      state = blank(this.iso());
      this.states.set(stage, state);
    }
    return state;
  }

  private writeThrottled(stage: PipelineStage) {
    const wait =
      (this.lastWrite.get(stage) ?? 0) + PROGRESS_EVERY_MS - this.now();
    if (wait <= 0) return this.write(stage);
    // Останнє значення все одно дійде до Redis, навіть якщо далі прогресу не буде
    if (!this.trailing.has(stage)) {
      this.trailing.set(
        stage,
        setTimeout(() => this.write(stage), wait),
      );
    }
  }

  private write(stage: PipelineStage) {
    clearTimeout(this.trailing.get(stage));
    this.trailing.delete(stage);
    this.lastWrite.set(stage, this.now());
    const value = JSON.stringify(this.state(stage));
    this.redis
      .hset(PIPELINE_STAGES_KEY, stage, value)
      .catch((error: unknown) => this.fail(error));
  }

  /** Збій Redis пишемо в лог один раз, а не з кожним товаром */
  private fail(error: unknown) {
    if (this.warned) return;
    this.warned = true;
    this.logger.warn(`Стан конвеєра не записано: ${errorText(error)}`);
  }

  private iso() {
    return new Date(this.now()).toISOString();
  }
}
