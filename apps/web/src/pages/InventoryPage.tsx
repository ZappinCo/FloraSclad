import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { InventoryItem } from '@flora/shared';
import { BackButton } from '../components/BackButton';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  addInventoryItem,
  cancelInventory,
  finishInventory,
  removeInventoryItem,
  updateInventoryItem,
} from '../api/inventories';
import { useInventory, useInventoryGroups } from '../hooks/useInventories';

type Filter = 'all' | 'uncounted' | 'discrepancy';

export function InventoryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const invId = Number(id);

  const { data: inventory, isLoading, isError } = useInventory(invId);
  const { data: allGroups = [] } = useInventoryGroups();

  const [localItems, setLocalItems] = useState<InventoryItem[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showFinish, setShowFinish] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    if (inventory) setLocalItems(inventory.items);
  }, [inventory]);

  const isReadOnly = inventory?.status !== 'in_progress';

  const filtered = useMemo(() => {
    return localItems.filter((i) => {
      if (search && !i.groupName.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (filter === 'uncounted' && i.actualQuantity !== null) return false;
      if (filter === 'discrepancy' && (i.discrepancy ?? 0) === 0) return false;
      return true;
    });
  }, [localItems, filter, search]);

  const counts = useMemo(() => {
    const total = localItems.length;
    const counted = localItems.filter((i) => i.actualQuantity !== null).length;
    const shortage = localItems
      .filter((i) => (i.discrepancy ?? 0) < 0)
      .reduce((s, i) => s + Math.abs(i.discrepancy!), 0);
    const surplus = localItems
      .filter((i) => (i.discrepancy ?? 0) > 0)
      .reduce((s, i) => s + i.discrepancy!, 0);
    const appliedShortage = localItems
      .filter((i) => (i.appliedDifference ?? 0) < 0)
      .reduce((s, i) => s + Math.abs(i.appliedDifference!), 0);
    const appliedSurplus = localItems
      .filter((i) => (i.appliedDifference ?? 0) > 0)
      .reduce((s, i) => s + i.appliedDifference!, 0);
    return { total, counted, shortage, surplus, appliedShortage, appliedSurplus };
  }, [localItems]);

  function handleChange(itemId: number, raw: string) {
    const value = raw.trim() === '' ? null : Math.max(0, parseInt(raw, 10) || 0);
    setLocalItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? {
              ...i,
              actualQuantity: value,
              discrepancy:
                value !== null ? value - i.accountingQuantity : null,
            }
          : i,
      ),
    );

    const existing = timers.current.get(itemId);
    if (existing) clearTimeout(existing);
    timers.current.set(
      itemId,
      setTimeout(async () => {
        try {
          await updateInventoryItem(invId, itemId, {
            actualQuantity: value,
          });
          queryClient.invalidateQueries({ queryKey: ['inventory', invId] });
        } catch (e) {
          // silent
        }
        timers.current.delete(itemId);
      }, 500),
    );
  }

  const finishMutation = useMutation({
    mutationFn: () => finishInventory(invId, {}),
    onSuccess: async () => {
      // Force-рефетч всего, что зависит от инвентаризации
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['inventories'] }),
        queryClient.refetchQueries({ queryKey: ['inventory', 'current'] }),
        queryClient.refetchQueries({ queryKey: ['products'] }),
      ]);
      queryClient.invalidateQueries({ queryKey: ['product'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-groups'] });
      setShowFinish(false);
      navigate('/inventories');
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelInventory(invId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['inventories'] }),
        queryClient.refetchQueries({ queryKey: ['inventory', 'current'] }),
      ]);
      setShowCancel(false);
      navigate('/inventories');
    },
    onError: (err: Error) => setActionError(err.message),
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-body-md text-text-secondary">
        Загрузка…
      </div>
    );
  }
  if (isError || !inventory) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p>Инвентаризация не найдена</p>
        <button
          className="button button-primary"
          onClick={() => navigate('/inventories')}
        >
          К списку
        </button>
      </div>
    );
  }

  const allCounted = counts.counted === counts.total && counts.total > 0;
  const groupsInInventory = new Set(localItems.map((i) => i.groupId));
  const availableGroups = allGroups.filter(
    (g) => !groupsInInventory.has(g.id),
  );

  return (
    <div className="mx-auto max-w-2xl p-5 pb-24">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton />
          <div className="min-w-0">
            <h1 className="text-heading-1 text-brand truncate">
              Инвентаризация #{inventory.id}
            </h1>
            <p className="text-body-sm text-text-secondary">
              {new Date(inventory.startedAt).toLocaleString('ru-RU')}
              {isReadOnly && ' • только просмотр'}
            </p>
          </div>
        </div>
      </header>

      {/* Прогресс */}
      <div className="frame p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-body-md text-text-secondary">
            {isReadOnly ? 'Проверено' : 'Пересчитано'}
          </span>
          <span className="text-body-md font-semibold text-text-primary">
            {counts.counted} из {counts.total}
          </span>
        </div>
        <div className="h-2 bg-surface rounded-full overflow-hidden">
          <div
            className="h-full bg-brand transition-all"
            style={{
              width: `${counts.total > 0 ? (counts.counted / counts.total) * 100 : 0}%`,
            }}
          />
        </div>
        {isReadOnly && (counts.appliedShortage > 0 || counts.appliedSurplus > 0) ? (
          <div className="mt-2 text-body-sm">
            Применено:{' '}
            {counts.appliedShortage > 0 && (
              <span className="text-cancelled-text">
                −{counts.appliedShortage} шт списано
              </span>
            )}
            {counts.appliedShortage > 0 && counts.appliedSurplus > 0 && ' • '}
            {counts.appliedSurplus > 0 && (
              <span className="text-assembled-text">
                +{counts.appliedSurplus} шт оприходовано
              </span>
            )}
          </div>
        ) : (
          (counts.shortage > 0 || counts.surplus > 0) && (
            <div className="mt-2 text-body-sm text-text-secondary">
              {counts.shortage > 0 && (
                <span className="text-cancelled-text">
                  −{counts.shortage} шт недостача
                </span>
              )}
              {counts.shortage > 0 && counts.surplus > 0 && ' • '}
              {counts.surplus > 0 && (
                <span className="text-assembled-text">
                  +{counts.surplus} шт излишек
                </span>
              )}
            </div>
          )
        )}
      </div>

      {/* Поиск и фильтры */}
      <div className="search mb-3">
        <Search className="search-icon h-5 w-5" />
        <input
          type="search"
          className="search-input"
          placeholder="Поиск по названию"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex gap-2 mb-3 overflow-x-auto scrollbar-hide">
        {(
          [
            ['all', 'Все'],
            ['uncounted', 'Не пересчитаны'],
            ['discrepancy', 'С расхождениями'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`px-3 py-1.5 rounded-full text-body-sm font-medium transition-colors whitespace-nowrap ${
              filter === value
                ? 'bg-brand text-white'
                : 'bg-surface text-text-secondary hover:bg-border'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Список */}
      <div className="flex flex-col gap-2">
        {filtered.length === 0 ? (
          <div className="frame py-8 text-center text-body-md text-text-secondary">
            Ничего не найдено
          </div>
        ) : (
          filtered.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              readOnly={!!isReadOnly}
              onChange={(v) => handleChange(item.id, v)}
              onRemove={
                item.addedManually && !isReadOnly
                  ? async () => {
                      await removeInventoryItem(invId, item.id);
                      queryClient.invalidateQueries({
                        queryKey: ['inventory', invId],
                      });
                    }
                  : undefined
              }
            />
          ))
        )}
      </div>

      {!isReadOnly && (
        <button
          className="button button-secondary w-full mt-3"
          onClick={() => setShowAdd(true)}
          disabled={availableGroups.length === 0}
        >
          <Plus className="h-4 w-4" />
          Добавить позицию
        </button>
      )}

      {actionError && (
        <div className="mt-3 rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text">
          {actionError}
        </div>
      )}

      {!isReadOnly && (
        <div className="mt-5 flex flex-col gap-2">
          <button
            className="button button-primary w-full py-3.5"
            disabled={!allCounted}
            onClick={() => setShowFinish(true)}
            title={
              !allCounted ? 'Сначала пересчитайте все позиции' : undefined
            }
          >
            <Check className="h-4 w-4" />
            Завершить инвентаризацию
          </button>
          <button
            className="button button-tertiary w-full"
            onClick={() => setShowCancel(true)}
          >
            Отменить инвентаризацию
          </button>
        </div>
      )}

      {showAdd && (
        <AddItemModal
          inventoryId={invId}
          availableGroups={availableGroups}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            queryClient.invalidateQueries({ queryKey: ['inventory', invId] });
          }}
        />
      )}

      {showFinish && (
        <ConfirmDialog
          title="Завершить инвентаризацию?"
          description={
            <>
              Проверено позиций: <strong>{counts.counted}</strong>
              <br />
              Совпадений:{' '}
              <strong>
                {localItems.filter((i) => i.discrepancy === 0).length}
              </strong>
              <br />
              Недостача:{' '}
              <strong className="text-cancelled-text">
                −{counts.shortage} шт
              </strong>
              <br />
              Излишек:{' '}
              <strong className="text-assembled-text">
                +{counts.surplus} шт
              </strong>
              <br />
              <br />
              Остатки будут скорректированы: недостача — списание по FEFO,
              излишки — оприходование.
            </>
          }
          confirmLabel="Завершить"
          variant="primary"
          busy={finishMutation.isPending}
          error={actionError}
          onConfirm={() => finishMutation.mutate()}
          onClose={() => {
            setShowFinish(false);
            setActionError(null);
          }}
        />
      )}

      {showCancel && (
        <ConfirmDialog
          title="Отменить инвентаризацию?"
          description="Введённые данные будут потеряны. Остатки склада не изменятся."
          confirmLabel="Отменить"
          variant="danger"
          busy={cancelMutation.isPending}
          error={actionError}
          onConfirm={() => cancelMutation.mutate()}
          onClose={() => {
            setShowCancel(false);
            setActionError(null);
          }}
        />
      )}
    </div>
  );
}

function ItemRow({
  item,
  readOnly,
  onChange,
  onRemove,
}: {
  item: InventoryItem;
  readOnly: boolean;
  onChange: (v: string) => void;
  onRemove?: () => void;
}) {
  const status =
    item.actualQuantity === null
      ? 'pending'
      : item.discrepancy === 0
        ? 'match'
        : (item.discrepancy ?? 0) < 0
          ? 'shortage'
          : 'surplus';

  const bg = {
    pending: 'bg-surface/50',
    match: 'bg-completed-bg/30 border-completed-text/30',
    shortage: 'bg-cancelled-bg/30 border-cancelled-text/30',
    surplus: 'bg-assembled-bg/30 border-assembled-text/30',
  }[status];

  const diffColor = {
    pending: 'text-text-secondary',
    match: 'text-completed-text',
    shortage: 'text-cancelled-text',
    surplus: 'text-assembled-text',
  }[status];

  // Что реально применилось (для завершённой инвентаризации)
  const applied = item.appliedDifference;
  const appliedLabel =
    applied === null || applied === undefined
      ? null
      : applied === 0
        ? 'без изменений'
        : applied < 0
          ? `списано ${Math.abs(applied)} шт`
          : `оприходовано ${applied} шт`;

  return (
    <div
      className={`rounded-xl border border-border p-3 flex flex-col gap-2 ${bg}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <span className="text-body-md font-semibold text-text-primary">
            {item.groupName}
          </span>
          <span className="text-body-sm text-text-secondary">
            По учёту: {item.accountingQuantity} шт
            {item.addedManually && ' • добавлено вручную'}
          </span>
        </div>
        {onRemove && (
          <button
            onClick={onRemove}
            className="rounded-lg p-1 text-text-tertiary hover:text-cancelled-text transition-colors"
            aria-label="Удалить"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        {readOnly ? (
          <div className="input flex items-center bg-surface text-text-primary">
            По факту: {item.actualQuantity ?? '—'}
          </div>
        ) : (
          <input
            type="number"
            min={0}
            className="input flex-1"
            value={item.actualQuantity ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="По факту"
          />
        )}
        <div
          className={`text-body-md font-semibold w-20 text-right ${diffColor}`}
        >
          {item.discrepancy === null
            ? '—'
            : item.discrepancy === 0
              ? '0'
              : item.discrepancy > 0
                ? `+${item.discrepancy}`
                : `${item.discrepancy}`}
        </div>
      </div>

      {/* Показываем, что реально применилось (только для завершённой) */}
      {readOnly && appliedLabel && (
        <div className="text-body-sm text-text-secondary border-t border-border/60 pt-2">
          <CheckCircle2 className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
          Применено: {appliedLabel}
        </div>
      )}
    </div>
  );
}


function AddItemModal({
  inventoryId,
  availableGroups,
  onClose,
  onSaved,
}: {
  inventoryId: number;
  availableGroups: { id: number; name: string; colorName: string | null }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [groupId, setGroupId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      addInventoryItem(inventoryId, { groupId: Number(groupId) }),
    onSuccess: onSaved,
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!groupId) return setError('Выберите группу');
    mutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !mutation.isPending) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-heading-2 text-text-primary">Добавить позицию</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-text-secondary hover:bg-surface"
            disabled={mutation.isPending}
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="field">
            <span className="field-label">Группа</span>
            <select
              className="input input-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              disabled={mutation.isPending}
            >
              <option value="">— Выберите —</option>
              {availableGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.colorName && ` (${g.colorName})`}
                </option>
              ))}
            </select>
            <small className="field-hint">
              Позиция будет добавлена с учётным количеством 0
            </small>
          </label>

          {error && (
            <div className="rounded-xl bg-cancelled-bg px-3 py-2 text-body-sm text-cancelled-text">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="button button-tertiary"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <>
                  <span className="button-loader" /> Добавление…
                </>
              ) : (
                'Добавить'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}