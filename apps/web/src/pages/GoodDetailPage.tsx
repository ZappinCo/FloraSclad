// src/pages/GoodDetailPage.tsx
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  History,
  MinusCircle,
  Package,
  Pencil,
  PlusCircle,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  GOODS_TYPE_LABELS,
  daysUntilExpiry,
  isSupplyExpired,
  type GoodItem,
  type Supply,
} from '@flora/shared';
import { fetchProduct, deleteProduct } from '../api/products';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function GoodDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);

  const { data: item, isLoading, isError, error } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => fetchProduct(productId),
    enabled: Number.isFinite(productId) && productId > 0,
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center p-5">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-r-transparent" />
      </main>
    );
  }

  if (isError || !item) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 p-5 pt-20">
        <AlertTriangle className="h-12 w-12 text-danger" />
        <p className="text-body-lg text-text-primary">Товар не найден</p>
        <p className="text-body-sm text-text-secondary">
          {error instanceof Error ? error.message : 'Возможно, он был удалён'}
        </p>
        <button
          onClick={() => navigate('/storage')}
          className="button button-primary mt-2"
        >
          На склад
        </button>
      </main>
    );
  }

  return <GoodDetail item={item} />;
}

function GoodDetail({ item }: { item: GoodItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(item.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.removeQueries({ queryKey: ['product', item.id] });
      navigate('/storage', { replace: true });
    },
    onError: (err: Error) => {
      setDeleteError(err.message || 'Не удалось удалить товар');
    },
  });

  const showFlowerInfo = item.type === 'flowers' || item.type === 'grass';

  const availableSupplies = item.supplies.filter((s) => s.quantityCurrent > 0);
  const activeSupplyId = availableSupplies[0]?.id;
  const nextSupplyId = availableSupplies[1]?.id;

  const activeSupply: Supply | undefined =
    availableSupplies[0] ?? item.supplies[item.supplies.length - 1];
  const currentPrice = activeSupply?.priceSell ?? 0;

  return (
    <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
      {/* ================= Header ================= */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="shrink-0 p-1 -ml-1 text-text-primary hover:bg-surface rounded-full transition-colors"
            aria-label="Назад"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-heading-1 text-text-primary tracking-tight truncate">
            {item.name}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => navigate(`/editgood/${item.id}`)}
            className="p-2 text-text-primary hover:bg-surface rounded-full transition-colors"
            aria-label="Редактировать товар"
            title="Редактировать товар"
          >
            <Pencil className="h-5 w-5" />
          </button>

          <button
            onClick={() => {
              setDeleteError(null);
              setConfirmDelete(true);
            }}
            className="p-2 text-text-secondary hover:bg-cancelled-bg hover:text-cancelled-text rounded-full transition-colors"
            aria-label="Удалить товар"
            title="Удалить товар"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* ================= Info ================= */}
      <section className="flex gap-4">
        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-surface">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-tertiary">
              <Package className="h-10 w-10" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 justify-center">
          <div className="text-body-md text-text-secondary">
            {showFlowerInfo && (
              <span>
                {item.color?.name ?? '—'}
                {item.size ? ` • ${item.size.lengthCm} см` : ''}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="badge badge-neutral gap-1">
              <Tag className="h-3 w-3" />
              {GOODS_TYPE_LABELS[item.type]}
            </span>
            {item.shelfLifeDays != null && (
              <span className="badge badge-neutral gap-1">
                <Clock className="h-3 w-3" />
                Срок: {item.shelfLifeDays} дн.
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ================= Stats ================= */}
      <section className="bg-brand-light rounded-2xl p-4 flex divide-x divide-brand-secondary/20">
        <div className="flex-1 flex flex-col gap-1 items-start px-2">
          <div className="flex items-center gap-1.5 text-body-sm text-text-secondary">
            <Coins className="h-4 w-4" />
            Текущая цена
          </div>
          <div className="text-heading-1 text-text-primary">
            {formatMoney(currentPrice)} ₽
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-1 items-start pl-4">
          <div className="flex items-center gap-1.5 text-body-sm text-text-secondary">
            <Package className="h-4 w-4" />
            Общий остаток
          </div>
          <div className="text-heading-1 text-text-primary">
            {item.totalQuantity} шт.
          </div>
        </div>
      </section>

      {/* ================= Batches ================= */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-2 text-text-primary">Партии товара</h2>
          <span className="text-body-sm text-text-secondary">
            {item.supplies.length} всего
          </span>
        </div>

        {item.supplies.length === 0 ? (
          <div className="frame py-6 text-center text-body-md text-text-secondary">
            Поставок ещё не было
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {item.supplies.map((supply) => {
              const isActive = supply.id === activeSupplyId;
              const isNext = supply.id === nextSupplyId;
              const isEmpty = supply.quantityCurrent === 0;
              const expired = isSupplyExpired(supply);

              return (
                <BatchCard
                  key={supply.id}
                  supply={supply}
                  isActive={isActive}
                  isNext={isNext}
                  isEmpty={isEmpty}
                  expired={expired}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* ================= Actions ================= */}
      <section className="flex flex-col gap-4 mt-2">
        <button
          className="button button-primary w-full py-3.5 rounded-xl text-button"
          disabled={item.supplies.length === 0}
          title={
            item.supplies.length === 0
              ? 'Переоценка станет доступна после приёмки'
              : undefined
          }
        >
          <Pencil className="h-5 w-5" />
          Переоценить товар
        </button>

        <div className="flex flex-col divide-y divide-border rounded-xl border border-border bg-background">
          <button
            onClick={() => navigate(`/supplies/new?productId=${item.id}`)}
            className="flex items-center justify-between p-4 text-body-md text-text-primary hover:bg-surface transition-colors"
          >
            <span className="flex items-center gap-3">
              <PlusCircle className="h-5 w-5 text-text-secondary" />
              Добавить поставку
            </span>
            <ChevronRight className="h-5 w-5 text-text-tertiary" />
          </button>

          <button
            className="flex items-center justify-between p-4 text-body-md text-text-primary hover:bg-surface transition-colors disabled:cursor-not-allowed disabled:text-text-disabled"
            disabled={item.totalQuantity === 0}
            title={
              item.totalQuantity === 0 ? 'На складе нет остатка' : undefined
            }
          >
            <span className="flex items-center gap-3">
              <MinusCircle className="h-5 w-5 text-text-secondary" />
              Списать товар
            </span>
            <ChevronRight className="h-5 w-5 text-text-tertiary" />
          </button>

          <button className="flex items-center justify-between p-4 text-body-md text-text-primary hover:bg-surface transition-colors">
            <span className="flex items-center gap-3">
              <History className="h-5 w-5 text-text-secondary" />
              История движения
            </span>
            <ChevronRight className="h-5 w-5 text-text-tertiary" />
          </button>
        </div>
      </section>

      {/* ================= Delete confirm ================= */}
      {confirmDelete && (
        <ConfirmDialog
          title="Удалить товар?"
          description={
            <>
              Товар <strong>{item.name}</strong> и все его партии
              ({item.supplies.length} шт.) будут удалены безвозвратно.
              {item.totalQuantity > 0 && (
                <>
                  <br />
                  <span className="text-cancelled-text">
                    На складе осталось {item.totalQuantity} шт.
                  </span>
                </>
              )}
            </>
          }
          confirmLabel="Удалить"
          variant="danger"
          busy={deleteMutation.isPending}
          error={deleteError}
          onConfirm={() => deleteMutation.mutate()}
          onClose={() => {
            setConfirmDelete(false);
            setDeleteError(null);
          }}
        />
      )}
    </main>
  );
}

// ============================================================
// Карточка партии
// ============================================================

function BatchCard({
  supply,
  isActive,
  isNext,
  isEmpty,
  expired,
}: {
  supply: Supply;
  isActive: boolean;
  isNext: boolean;
  isEmpty: boolean;
  expired: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 flex flex-col gap-3 ${
        isActive ? 'border-brand' : 'border-border'
      } ${isEmpty ? 'opacity-60' : ''}`}
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 text-text-primary text-body-md font-semibold">
          <Calendar className="h-4 w-4 text-text-secondary" />
          {formatDate(supply.receivedAt)}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {expired && (
            <span className="badge badge-cancelled gap-1">
              <AlertTriangle className="h-3 w-3" />
              Просрочено
            </span>
          )}
          {!expired && isActive && (
            <span className="badge bg-brand text-white gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Активная
            </span>
          )}
          {!expired && isNext && (
            <span className="badge bg-surface text-text-secondary gap-1">
              <Clock className="h-3 w-3" />
              Следующая
            </span>
          )}
          {isEmpty && (
            <span className="badge badge-neutral badge-sm">Пустая</span>
          )}
        </div>
      </div>

      <hr className="border-border/60" />

      <div className="flex flex-col gap-2.5">
        <Row
          icon={<Package className="h-4 w-4" />}
          label="Остаток"
          value={
            <span className="font-medium text-text-primary">
              {supply.quantityCurrent} / {supply.quantity} шт.
            </span>
          }
        />
        <Row
          icon={<Coins className="h-4 w-4" />}
          label="Закупочная цена"
          value={
            <span className="font-medium text-text-primary">
              {formatMoney(supply.priceBuy)} ₽
            </span>
          }
        />
        <Row
          icon={<Tag className="h-4 w-4" />}
          label="Розничная цена"
          value={
            <span className="font-bold text-text-primary">
              {formatMoney(supply.priceSell)} ₽
            </span>
          }
        />
        {supply.expiryDate && (
          <Row
            icon={<Calendar className="h-4 w-4" />}
            label="Срок годности"
            value={
              <ExpiryBadge expiryDate={supply.expiryDate} expired={expired} />
            }
          />
        )}
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex justify-between items-center text-body-md">
      <span className="flex items-center gap-2 text-text-secondary">
        {icon}
        {label}
      </span>
      {value}
    </div>
  );
}

function ExpiryBadge({
  expiryDate,
  expired,
}: {
  expiryDate: string;
  expired: boolean;
}) {
  const days = daysUntilExpiry({ expiryDate } as Supply);
  const formatted = formatDate(expiryDate);

  if (expired && days != null) {
    return (
      <span className="font-medium text-cancelled-text">
        {formatted} ({Math.abs(days)} дн. назад)
      </span>
    );
  }
  if (days == null) {
    return <span className="font-medium text-text-primary">{formatted}</span>;
  }
  if (days === 0) {
    return (
      <span className="font-medium text-assembled-text">
        {formatted} (сегодня)
      </span>
    );
  }
  if (days <= 3) {
    return (
      <span className="font-medium text-assembled-text">
        {formatted} (осталось {days} дн.)
      </span>
    );
  }
  return <span className="font-medium text-text-primary">{formatted}</span>;
}

// ============================================================
// Хелперы
// ============================================================

function formatMoney(value: number): string {
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}