import type { PipelineDto, PipelineStageDto } from '@/api/generated/model';
import {
  chainFraction,
  freshErrors,
  fullView,
  layoutPipeline,
  MAX_ZOOM,
  panBy,
  pipelineBusy,
  zoomAt,
  zoomOf,
} from './pipeline-layout';

const stage = (name: PipelineStageDto['stage'], patch: Partial<PipelineStageDto> = {}): PipelineStageDto => ({
  stage: name,
  status: 'idle',
  phase: null,
  done: null,
  total: null,
  fraction: null,
  rate: null,
  startedAt: null,
  finishedAt: null,
  updatedAt: null,
  summary: null,
  errors: [],
  ...patch,
});

const pipeline = (patch: Partial<PipelineDto> = {}): PipelineDto => ({
  generatedAt: '2026-12-08T12:00:00.000Z',
  worker: { alive: true, heartbeatAt: '2026-12-08T11:59:50.000Z' },
  queues: { tasks: 0, tasksProcessing: 0, results: 0, resultsProcessing: 0, dead: 0, matchingRequests: 0 },
  stages: (['ingestion', 'matching', 'search', 'scheduler', 'maintenance', 'rates'] as const).map((name) =>
    stage(name),
  ),
  chains: [
    {
      slug: 'silpo',
      name: 'Сільпо',
      countryCode: 'UA',
      source: 'site',
      scrapeEnabled: true,
      state: 'running',
      run: null,
      progress: null,
    },
    {
      slug: 'aldi-sued',
      name: 'ALDI SÜD',
      countryCode: 'DE',
      source: 'site',
      scrapeEnabled: true,
      state: 'idle',
      run: null,
      progress: null,
    },
    {
      slug: 'lidl-de',
      name: 'Lidl',
      countryCode: 'DE',
      source: 'open-prices',
      scrapeEnabled: false,
      state: 'disabled',
      run: null,
      progress: null,
    },
  ],
  ...patch,
});

describe('layoutPipeline', () => {
  it('кожна мережа, стадія й черга має вузол, вузли не перекриваються', () => {
    const layout = layoutPipeline(pipeline());
    expect(layout.boxes.has('chain:lidl-de')).toBe(true);
    expect(layout.boxes.has('stage:rates')).toBe(true);
    expect(layout.boxes.has('queue:dead')).toBe(true);
    const boxes = [...layout.boxes.values()];
    for (const [i, a] of boxes.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(layout.width);
      expect(a.y + a.h).toBeLessThanOrEqual(layout.height);
      for (const b of boxes.slice(i + 1)) {
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        expect(overlap).toBe(false);
      }
    }
  });

  it('анімує лише ребра, якими зараз ідуть дані', () => {
    const layout = layoutPipeline(pipeline());
    const active = layout.edges.filter((edge) => edge.active).map((edge) => `${edge.from}>${edge.to}`);
    expect(active).toEqual(['queue:tasks>chain:silpo', 'chain:silpo>queue:results']);
  });
});

describe('pipelineBusy', () => {
  it('обхід мережі чи черга — часте оновлення; тиша — рідке', () => {
    expect(pipelineBusy(pipeline())).toBe(true);
    const quiet = pipeline({ chains: [] });
    expect(pipelineBusy(quiet)).toBe(false);
    expect(pipelineBusy({ ...quiet, queues: { ...quiet.queues!, results: 5 } })).toBe(true);
  });
});

describe('freshErrors', () => {
  it('рахує лише помилки за останню добу', () => {
    const errors = [
      { at: '2026-12-08T11:00:00.000Z', message: 'свіжа', repeat: 1 },
      { at: '2026-12-06T11:00:00.000Z', message: 'стара', repeat: 3 },
    ];
    expect(freshErrors(stage('matching', { errors }), '2026-12-08T12:00:00.000Z')).toBe(1);
  });
});

describe('chainFraction', () => {
  const chain = pipeline().chains[0];
  const progress = {
    pages: 30,
    items: 900,
    category: 'Молоко',
    categoryIndex: 3,
    categories: 10,
    page: 2,
    lastPage: 4,
    at: '2026-12-08T12:00:00.000Z',
  };

  it('перший обхід — з категорій і сторінок парсера', () => {
    expect(chainFraction({ ...chain, progress })).toBeCloseTo(0.25);
    expect(chainFraction({ ...chain, progress: { ...progress, lastPage: null } })).toBeCloseTo(0.2);
    expect(chainFraction({ ...chain, progress: null })).toBeNull();
  });
});

describe('масштаб і пересування', () => {
  const full = fullView(1000, 500);

  it('масштаб навколо курсора: точка під ним лишається на місці', () => {
    const view = zoomAt(full, full, 2, 250, 100);
    expect(zoomOf(view, full)).toBe(2);
    expect(view).toEqual({ x: 125, y: 50, w: 500, h: 250 });
    // Та сама частка ширини й висоти — під курсором та сама точка
    expect((250 - view.x) / view.w).toBeCloseTo(250 / 1000);
  });

  it('масштаб не виходить за межі, а віддалення повертає всю схему', () => {
    expect(zoomOf(zoomAt(full, full, 100, 500, 250), full)).toBe(MAX_ZOOM);
    expect(zoomAt(zoomAt(full, full, 3, 900, 400), full, 0.01, 0, 0)).toEqual(full);
  });

  it('пересування не виводить схему за край', () => {
    const view = zoomAt(full, full, 2, 500, 250);
    expect(panBy(view, full, -1000, -1000)).toMatchObject({ x: 0, y: 0 });
    expect(panBy(view, full, 1000, 1000)).toMatchObject({ x: 500, y: 250 });
    expect(panBy(full, full, 100, 0)).toEqual(full);
  });
});
