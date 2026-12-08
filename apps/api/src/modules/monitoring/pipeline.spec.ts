import type { StageState } from '@repo/contracts';
import { chainState, sourceOf, stageView } from './pipeline';

const state = (patch: Partial<StageState> = {}): StageState => ({
  status: 'running',
  phase: 'Рішення',
  done: 30,
  total: 120,
  rate: 12,
  startedAt: '2026-12-08T10:00:00Z',
  finishedAt: null,
  updatedAt: '2026-12-08T10:00:02Z',
  summary: 'Оброблено 10',
  errors: [],
  ...patch,
});

describe('sourceOf', () => {
  it('Open Prices — *-prices і Lidl, решта — сайт мережі', () => {
    expect(sourceOf('kaufland-de-prices')).toBe('open-prices');
    expect(sourceOf('lidl-de')).toBe('open-prices');
    expect(sourceOf('kaufland-de')).toBe('site');
    expect(sourceOf('silpo')).toBe('site');
  });
});

describe('chainState', () => {
  it('запуск без heartbeat — завис', () => {
    expect(chainState(true, { status: 'RUNNING' }, true)).toBe('running');
    expect(chainState(true, { status: 'RUNNING' }, false)).toBe('stalled');
  });

  it('вимкнена мережа — disabled, але запуск, що йде, видно', () => {
    expect(chainState(false, { status: 'FAILED' }, false)).toBe('disabled');
    expect(chainState(false, { status: 'QUEUED' }, false)).toBe('queued');
  });

  it('підсумок останнього запуску', () => {
    expect(chainState(true, { status: 'FAILED' }, false)).toBe('error');
    expect(chainState(true, { status: 'PARTIAL' }, false)).toBe('warning');
    expect(chainState(true, { status: 'SUCCESS' }, false)).toBe('idle');
    expect(chainState(true, null, false)).toBe('idle');
  });
});

describe('stageView', () => {
  it('частка поточної фази', () => {
    expect(stageView('matching', state(), true)).toMatchObject({
      status: 'running',
      fraction: 0.25,
      rate: 12,
    });
  });

  it('воркер не запущений — offline без прогресу, але з підсумком і помилками', () => {
    const errors = [{ at: '2026-12-08T10:00:01Z', message: 'x', repeat: 1 }];
    expect(stageView('matching', state({ errors }), false)).toMatchObject({
      status: 'offline',
      phase: null,
      fraction: null,
      summary: 'Оброблено 10',
      errors,
    });
  });

  it('запис карток: усього = записано + те, що в черзі', () => {
    const view = stageView(
      'ingestion',
      state({ done: 300, total: null }),
      true,
      100,
    );
    expect(view).toMatchObject({ total: 400, fraction: 0.75 });
  });

  it('стадія, якої ще не було, — idle', () => {
    expect(stageView('rates', null, true)).toMatchObject({
      status: 'idle',
      updatedAt: null,
      errors: [],
    });
  });
});
