import { PIPELINE_STAGES_KEY, StageState } from '@repo/contracts';
import { PROGRESS_EVERY_MS, StageReporter } from './stage-reporter';

class FakeRedis {
  hash: Record<string, string> = {};
  writes = 0;
  hset(_key: string, field: string, value: string) {
    this.hash[field] = value;
    this.writes++;
    return Promise.resolve(1);
  }
  hgetall() {
    return Promise.resolve({ ...this.hash });
  }
  disconnect() {}
}

class TestReporter extends StageReporter {
  constructor(redis: FakeRedis, clock: { t: number }) {
    super();
    this.redis = redis as never;
    this.now = () => clock.t;
  }
}

const read = (redis: FakeRedis, stage: string) =>
  JSON.parse(redis.hash[stage]) as StageState;

describe('StageReporter', () => {
  let redis: FakeRedis;
  let clock: { t: number };
  let reporter: TestReporter;

  beforeEach(() => {
    redis = new FakeRedis();
    clock = { t: Date.parse('2026-12-08T10:00:00Z') };
    reporter = new TestReporter(redis, clock);
  });
  afterEach(() => reporter.onModuleDestroy());

  it('пише старт, фазу й підсумок одразу', () => {
    reporter.start('matching', 'Словник');
    expect(read(redis, 'matching')).toMatchObject({
      status: 'running',
      phase: 'Словник',
      startedAt: '2026-12-08T10:00:00.000Z',
    });
    reporter.phase('matching', 'Рішення', 200);
    expect(read(redis, 'matching')).toMatchObject({ done: 0, total: 200 });
    reporter.finish('matching', '200 карток');
    expect(read(redis, 'matching')).toMatchObject({
      status: 'idle',
      phase: null,
      summary: '200 карток',
    });
    expect(Object.keys(redis.hash)).toEqual(['matching']);
    expect(PIPELINE_STAGES_KEY).toBe('pipeline:stages');
  });

  it('прогрес — не частіше ніж раз на 2 с, зі швидкістю', () => {
    reporter.start('ingestion', 'Запис карток');
    const before = redis.writes;
    clock.t += 500;
    reporter.progress('ingestion', 10);
    expect(redis.writes).toBe(before);
    clock.t += PROGRESS_EVERY_MS;
    reporter.progress('ingestion', 50);
    expect(redis.writes).toBe(before + 1);
    expect(read(redis, 'ingestion')).toMatchObject({ done: 50, rate: 20 });
  });

  it('однакові помилки підряд згортає, статус error скидає наступний старт', () => {
    reporter.start('rates');
    reporter.failed('rates', 'HTTP 503');
    reporter.failed('rates', 'HTTP 503');
    expect(read(redis, 'rates')).toMatchObject({
      status: 'error',
      errors: [{ message: 'HTTP 503', repeat: 2 }],
    });
    reporter.start('rates');
    expect(read(redis, 'rates').status).toBe('running');
    expect(read(redis, 'rates').errors).toHaveLength(1);
  });

  it('після перезапуску «running» попереднього процесу стає idle', async () => {
    reporter.start('matching', 'Рішення', 10);
    reporter.warn('matching', 'картка x');
    const next = new TestReporter(redis, clock);
    await next.onApplicationBootstrap();
    expect(read(redis, 'matching')).toMatchObject({
      status: 'idle',
      phase: null,
      errors: [{ message: 'картка x' }],
    });
    next.onModuleDestroy();
  });
});

describe('StageReporter.settle', () => {
  it('знімає «повторює» без роботи й не чіпає підсумок', () => {
    const redis = new FakeRedis();
    const reporter = new TestReporter(redis, {
      t: Date.parse('2026-12-08T10:00:00Z'),
    });
    reporter.start('ingestion', 'Запис карток');
    reporter.finish('ingestion', 'Записано повідомлень: 40');
    reporter.settle('ingestion');
    const writes = redis.writes;
    reporter.retrying('ingestion', 'Redis: ECONNREFUSED');
    reporter.settle('ingestion');
    expect(redis.writes).toBe(writes + 2);
    expect(read(redis, 'ingestion')).toMatchObject({
      status: 'idle',
      summary: 'Записано повідомлень: 40',
    });
    reporter.onModuleDestroy();
  });
});

describe('StageReporter.onApplicationBootstrap', () => {
  it('не затирає стадію, яку цей процес уже почав', async () => {
    const redis = new FakeRedis();
    const clock = { t: Date.parse('2026-12-08T10:00:00Z') };
    const old = new TestReporter(redis, clock);
    old.start('rates');
    old.onModuleDestroy();

    const next = new TestReporter(redis, clock);
    next.start('rates', 'Запит ЄЦБ і НБУ');
    await next.onApplicationBootstrap();
    // «running» цього процесу — не залишок упалого, його не скидаємо
    expect(read(redis, 'rates')).toMatchObject({
      status: 'running',
      phase: 'Запит ЄЦБ і НБУ',
    });
    next.onModuleDestroy();
  });
});
