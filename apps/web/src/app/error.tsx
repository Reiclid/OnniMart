'use client';

import { buttonStyles } from '@/components/ui';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl space-y-4 border border-line-medium bg-surface p-6">
      <h1 className="heading text-title text-danger">Не вдалося отримати дані</h1>
      <p className="text-body-sm text-fg-muted">{error.message}</p>
      <p className="text-body-sm text-fg-muted">
        Перевірте, що запущені інфраструктура (<code>bun run infra:up</code>) та API (
        <code>bun run dev:api</code>, порт 3001).
      </p>
      <button
        type="button"
        onClick={reset}
        className={buttonStyles.primary}
      >
        Спробувати ще раз
      </button>
    </div>
  );
}
