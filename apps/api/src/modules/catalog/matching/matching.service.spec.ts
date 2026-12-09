import type { MatchReport } from '@repo/contracts';
import type { StageReporter } from '../../../common/stage-reporter';
import type { PrismaService } from '../../../prisma/prisma.service';
import { MatchingService, summaryOf } from './matching.service';

describe('MatchingService і схема конвеєра', () => {
  it('підсумок пакета — один рядок з усіма лічильниками', () => {
    const report: MatchReport = {
      startedAt: '',
      finishedAt: '',
      processed: 120,
      byBarcode: 40,
      fuzzy: 30,
      review: 10,
      newVariants: 5,
      newProducts: 35,
      skipped: 2,
      failed: 1,
    };
    expect(summaryOf(report)).toBe(
      'Оброблено 120: штрихкод 40, назва 30, модерація 10, нові фасування 5, нові товари 35; пропущено 2, збоїв 1',
    );
  });

  it('збій пакета позначає стадію як помилкову й летить далі', async () => {
    const prisma = {
      $queryRaw: jest.fn(async () => {
        throw new Error('БД недоступна');
      }),
    };
    const stages = { start: jest.fn(), failed: jest.fn() };
    const service = new MatchingService(
      prisma as unknown as PrismaService,
      undefined,
      stages as unknown as StageReporter,
    );
    // Без справжнього Redis: publish() лише пише стан
    Object.assign(service, { redis: { set: jest.fn(async () => 'OK') } });

    await expect(service.run()).rejects.toThrow('БД недоступна');
    expect(stages.start).toHaveBeenCalledWith('matching', 'Словник');
    expect(stages.failed).toHaveBeenCalledWith(
      'matching',
      expect.stringContaining('БД недоступна'),
    );
  });
});
