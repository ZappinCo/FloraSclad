import { useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardList, Clock, Play, X } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { useInventories, useCurrentInventory } from '../hooks/useInventories';
import { createInventory } from '../api/inventories';
import { useState } from 'react';

export function InventoriesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: current } = useCurrentInventory();
  const { data: history = [], isLoading } = useInventories();
  const [error, setError] = useState<string | null>(null);

  const startMutation = useMutation({
    mutationFn: () => createInventory(),
    onSuccess: (inv) => {
      queryClient.invalidateQueries({ queryKey: ['inventories'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      navigate(`/inventories/${inv.id}`);
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="mx-auto max-w-2xl p-5 pb-24">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BackButton />
          <h1 className="text-heading-1 text-brand">Инвентаризация</h1>
        </div>
      </header>

      {current && (
        <div className="frame mb-4 border border-brand">
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-brand" />
              <div>
                <div className="text-body-md font-semibold text-text-primary">
                  Активная инвентаризация #{current.id}
                </div>
                <div className="text-body-sm text-text-secondary">
                  Начата{' '}
                  {new Date(current.startedAt).toLocaleString('ru-RU')} •{' '}
                  {current.summary.countedItems} из{' '}
                  {current.summary.totalItems} пересчитано
                </div>
              </div>
            </div>
            <button
              className="button button-primary"
              onClick={() => navigate(`/inventories/${current.id}`)}
            >
              <Play className="h-4 w-4" />
              Продолжить
            </button>
          </div>
        </div>
      )}

      {!current && (
        <div className="frame mb-6">
          <div className="p-4 flex flex-col gap-3">
            <p className="text-body-md text-text-secondary">
              Инвентаризация считает остатки цветов и зелени по группам
              (тип + цвет). Упаковка и декор пока не учитываются.
            </p>
            <button
              className="button button-primary w-full"
              onClick={() => startMutation.mutate()}
              disabled={startMutation.isPending}
            >
              {startMutation.isPending ? (
                <>
                  <span className="button-loader" /> Создание…
                </>
              ) : (
                <>
                  <ClipboardList className="h-4 w-4" />
                  Начать новую инвентаризацию
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text flex items-start gap-2">
          <X className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <h2 className="text-heading-3 text-text-primary mb-2">История</h2>
      {isLoading ? (
        <div className="py-6 text-center text-body-md text-text-secondary">
          Загрузка…
        </div>
      ) : history.length === 0 ? (
        <div className="frame py-6 text-center text-body-md text-text-secondary">
          Инвентаризаций ещё не было
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {history.map((inv) => (
            <div
              key={inv.id}
              className="frame p-4 cursor-pointer hover:bg-surface/50 transition-colors"
              onClick={() => navigate(`/inventories/${inv.id}`)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-body-md font-semibold text-text-primary">
                    #{inv.id}
                  </span>
                  <StatusBadge status={inv.status} />
                </div>
                <span className="text-body-sm text-text-secondary">
                  {new Date(inv.startedAt).toLocaleDateString('ru-RU', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="mt-1 text-body-sm text-text-secondary">
                {inv.summary.countedItems} / {inv.summary.totalItems}{' '}
                пересчитано
                {inv.summary.shortageUnits > 0 &&
                  ` • −${inv.summary.shortageUnits} шт`}
                {inv.summary.surplusUnits > 0 &&
                  ` • +${inv.summary.surplusUnits} шт`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'completed') {
    return (
      <span className="badge badge-completed badge-sm gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Завершена
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="badge badge-cancelled badge-sm gap-1">
        <X className="h-3 w-3" />
        Отменена
      </span>
    );
  }
  return (
    <span className="badge badge-assembled badge-sm gap-1">
      <Clock className="h-3 w-3" />
      В процессе
    </span>
  );
}