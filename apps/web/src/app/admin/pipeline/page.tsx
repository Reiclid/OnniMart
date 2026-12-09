import { getPipeline } from '@/api/generated/monitoring/monitoring';
import { pipelineSignatureAction } from '@/app/actions';
import { AutoRefresh } from '@/components/AutoRefresh';
import { PipelineDiagram } from '@/components/PipelineDiagram';
import { formatDateTime, formatNumber } from '@/lib/format';
import { pipelineBusy } from '@/lib/pipeline-layout';
import { pipelineSignature } from '@/lib/poll-signature';

export const dynamic = 'force-dynamic';

/** Схема конвеєра: що система робить зараз, прогрес кожної стадії, що стоїть і де помилки */
export default async function PipelinePage() {
  const { data } = await getPipeline();
  const busy = pipelineBusy(data);
  const failing = data.stages.filter((stage) => stage.status === 'error').length;
  const broken = data.chains.filter((chain) => chain.state === 'error' || chain.state === 'stalled').length;
  const dead = data.queues?.dead ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Конвеєр</h1>
          <p className="text-sm text-slate-500">
            Шлях даних від розкладу до пошуку. Натисніть на вузол, щоб побачити деталі.
          </p>
        </div>
        <AutoRefresh
          active
          signature={pipelineSignature(data)}
          probe={pipelineSignatureAction}
          intervalMs={busy ? 3000 : 10000}
          label={busy ? 'Іде робота — оновлення кожні 3 с' : 'Усе стоїть — оновлення кожні 10 с'}
        />
      </div>

      {!data.worker.alive && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <span className="font-semibold">Воркер не запущений.</span> Запис, зіставлення, пошук і розклад стоять;
          останній сигнал — {formatDateTime(data.worker.heartbeatAt)}. Запустіть{' '}
          <code className="rounded bg-red-100 px-1">bun run dev:worker</code>.
        </div>
      )}
      {data.queues === null && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Redis недоступний: черги й стадії невідомі, видно лише запуски з бази.
        </div>
      )}
      {(failing > 0 || broken > 0 || dead > 0) && (
        <p className="text-sm text-red-700">
          Потребує уваги:{' '}
          {[
            failing > 0 && `стадій з помилкою — ${failing}`,
            broken > 0 && `мереж зі збоєм — ${broken}`,
            dead > 0 && `не оброблених повідомлень — ${formatNumber(dead)}`,
          ]
            .filter(Boolean)
            .join(', ')}
          .
        </p>
      )}

      <PipelineDiagram data={data} />
    </div>
  );
}
