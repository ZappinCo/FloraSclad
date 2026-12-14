import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  ShoppingBag,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  BOUQUET_STATUS_LABELS,
  BOUQUET_TYPE_LABELS,
} from '@flora/shared';
import {
  deleteBouquet,
  disassembleBouquet,
  updateBouquetStatus,
} from '../api/bouquets';
import { quickSale } from '../api/orders';
import { useBouquet } from '../hooks/useBouquets';
import { BackButton } from '../components/BackButton';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function BouquetDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const bouquetId = Number(id);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmDisassemble, setConfirmDisassemble] = useState(false);
  const [confirmSell, setConfirmSell] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: bouquet, isLoading, isError } = useBouquet(bouquetId);

  const disassembleMutation = useMutation({
    mutationFn: () => disassembleBouquet(bouquetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.invalidateQueries({ queryKey: ['bouquet', bouquetId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setConfirmDisassemble(false);
      setActionError(null);
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteBouquet(bouquetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.removeQueries({ queryKey: ['bouquet', bouquetId] });
      navigate('/bouquets', { replace: true });
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: (status: 'agreed' | 'not_agreed') =>
      updateBouquetStatus(bouquetId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.invalidateQueries({ queryKey: ['bouquet', bouquetId] });
      setActionError(null);
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const sellMutation = useMutation({
    mutationFn: () =>
      quickSale({
        items: [
          { type: 'bouquet', bouquetId: bouquet!.id, quantity: 1 },
        ],
        paymentStatus:"paid"
      }),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.invalidateQueries({ queryKey: ['bouquet', bouquetId] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setConfirmSell(false);
      navigate(`/orders/${order.id}`);
    },
    onError: (err: Error) => setActionError(err.message),
  });

  if (isLoading) {
    return <div className="p-6 text-center">Загрузка…</div>;
  }
  if (isError || !bouquet) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p>Букет не найден</p>
        <button
          className="button button-primary"
          onClick={() => navigate('/bouquets')}
        >
          К списку
        </button>
      </div>
    );
  }

  const isDisassembled = bouquet.disassembledAt !== null;
  const isEmpty = bouquet.items.length === 0;
  const canApprove =
    !bouquet.isSold &&
    bouquet.type === 'order' &&
    bouquet.status === 'not_agreed' &&
    !isDisassembled;
  const canDelete = !bouquet.isSold && (isEmpty || isDisassembled);

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton />
          <h1 className="text-heading-1 text-brand truncate">
            {bouquet.name}
          </h1>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!isDisassembled && !bouquet.isSold && (
            <button
              onClick={() => navigate(`/bouquets/${bouquet.id}/edit`)}
              className="p-2 text-text-primary hover:bg-surface rounded-full transition-colors"
              aria-label="Редактировать"
            >
              <Pencil className="h-5 w-5" />
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => {
                setActionError(null);
                setConfirmDelete(true);
              }}
              className="p-2 text-text-secondary hover:bg-cancelled-bg hover:text-cancelled-text rounded-full transition-colors"
              aria-label="Удалить"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      {/* Бейджи */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span
          className={`badge ${
            bouquet.type === 'shop_window'
              ? 'badge-neutral'
              : 'badge-approved'
          }`}
        >
          {BOUQUET_TYPE_LABELS[bouquet.type]}
        </span>
        {bouquet.type === 'order' && (
          <span
            className={`badge ${
              bouquet.status === 'agreed'
                ? 'badge-completed'
                : 'badge-assembled'
            }`}
          >
            {BOUQUET_STATUS_LABELS[bouquet.status]}
          </span>
        )}
        {isEmpty && <span className="badge badge-cancelled">Пустой</span>}
        {bouquet.isSold && (
          <span className="badge badge-completed gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Продан
          </span>
        )}
        {isDisassembled && (
          <span className="badge badge-cancelled gap-1">
            <Undo2 className="h-3 w-3" />
            Разобран
          </span>
        )}
      </div>

      {bouquet.imageUrl && (
        <div className="mb-4 overflow-hidden rounded-2xl bg-surface aspect-video">
          <img
            src={bouquet.imageUrl}
            alt={bouquet.name}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {bouquet.type === 'order' &&
        (bouquet.referenceUrl ||
          bouquet.customerNote ||
          bouquet.requestedPrice != null) && (
          <div className="frame mb-4 p-4 flex flex-col gap-3">
            <h2 className="text-heading-3 text-text-primary">
              Пожелания клиента
            </h2>
            {bouquet.referenceUrl && (
              <div>
                <div className="field-label mb-2">Референс</div>
                <div className="overflow-hidden rounded-xl bg-surface aspect-square max-h-64">
                  <img
                    src={bouquet.referenceUrl}
                    alt="Референс"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}
            {bouquet.customerNote && (
              <div>
                <div className="field-label mb-2">Комментарий</div>
                <p className="text-body-md text-text-primary whitespace-pre-wrap">
                  {bouquet.customerNote}
                </p>
              </div>
            )}
            {bouquet.requestedPrice != null && (
              <div className="flex justify-between text-body-md">
                <span className="text-text-secondary">
                  Ожидаемая стоимость
                </span>
                <span className="font-semibold text-text-primary">
                  {bouquet.requestedPrice} ₽
                </span>
              </div>
            )}
          </div>
        )}

      <h2 className="text-heading-3 mb-2">Состав</h2>
      {isEmpty ? (
        <div className="frame p-4 mb-4 text-body-md text-text-secondary text-center">
          Пока нет товаров — отредактируйте букет, чтобы добавить
        </div>
      ) : (
        <div className="flex flex-col gap-2 mb-4">
          {bouquet.items.map((i) => (
            <div
              key={i.id}
              className="frame flex items-center justify-between p-3"
            >
              <div className="flex flex-col">
                <span className="text-body-md text-text-primary font-medium">
                  {i.productName}
                </span>
                <span className="text-body-sm text-text-secondary">
                  {i.quantity} × {i.pricePerUnit} ₽
                </span>
              </div>
              <span className="text-body-md font-semibold text-text-primary">
                {i.lineTotal} ₽
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="frame flex flex-col gap-2 p-4 mb-4">
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary">Стоимость товаров</span>
          <span className="text-text-primary">{bouquet.itemsTotal} ₽</span>
        </div>
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" />
            Работа флориста
          </span>
          <span className="text-text-primary">{bouquet.workCost} ₽</span>
        </div>
        <hr className="border-border/60" />
        <div className="flex justify-between text-heading-2">
          <span className="text-text-primary">Итого</span>
          <span className="text-brand">{bouquet.totalCost} ₽</span>
        </div>
      </div>

      {/* Действия */}
      <div className="flex flex-col gap-2">
        {canApprove && (
          <button
            className="button button-primary w-full py-3.5"
            onClick={() => statusMutation.mutate('agreed')}
            disabled={statusMutation.isPending}
          >
            <CheckCircle2 className="h-5 w-5" />
            Согласовать букет
          </button>
        )}
        {bouquet.type === 'order' &&
          bouquet.status === 'agreed' &&
          !isDisassembled &&
          !bouquet.isSold && (
            <button
              className="button button-ghost w-full"
              onClick={() => statusMutation.mutate('not_agreed')}
              disabled={statusMutation.isPending}
            >
              <X className="h-5 w-5" />
              Снять согласование
            </button>
          )}

        {/* Продать из магазина */}
        {!isEmpty && !isDisassembled && !bouquet.isSold && (
          <button
            className="button button-primary w-full py-3.5"
            onClick={() => {
              setActionError(null);
              setConfirmSell(true);
            }}
            disabled={sellMutation.isPending}
          >
            <ShoppingBag className="h-5 w-5" />
            Продать из магазина
          </button>
        )}

        {!isEmpty && !isDisassembled && !bouquet.isSold && (
          <button
            className="button button-tertiary w-full py-3.5"
            onClick={() => {
              setActionError(null);
              setConfirmDisassemble(true);
            }}
            disabled={disassembleMutation.isPending}
          >
            <Undo2 className="h-5 w-5" />
            Разобрать букет
          </button>
        )}
      </div>

      {actionError && (
        <div className="mt-3 rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text">
          {actionError}
        </div>
      )}

      {confirmDisassemble && (
        <ConfirmDialog
          title="Разобрать букет?"
          description="Все товары вернутся на склад в те же партии. Букет останется в истории как «разобран»."
          confirmLabel="Разобрать"
          variant="primary"
          busy={disassembleMutation.isPending}
          error={actionError}
          onConfirm={() => disassembleMutation.mutate()}
          onClose={() => {
            setConfirmDisassemble(false);
            setActionError(null);
          }}
        />
      )}

      {confirmSell && (
        <ConfirmDialog
          title="Продать букет из магазина?"
          description={
            <>
              Будет создан заказ <strong>самовывоз</strong> с клиентом{' '}
              <strong>«Из магазина»</strong> на сумму{' '}
              <strong>{bouquet.totalCost} ₽</strong>. Статус — «Доставлен»,
              оплата — <strong>«Оплачен»</strong>.
            </>
          }
          confirmLabel="Продать"
          variant="primary"
          busy={sellMutation.isPending}
          error={actionError}
          onConfirm={() => sellMutation.mutate()}
          onClose={() => {
            setConfirmSell(false);
            setActionError(null);
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Удалить букет?"
          description="Запись о букете будет удалена безвозвратно."
          confirmLabel="Удалить"
          variant="danger"
          busy={deleteMutation.isPending}
          error={actionError}
          onConfirm={() => deleteMutation.mutate()}
          onClose={() => {
            setConfirmDelete(false);
            setActionError(null);
          }}
        />
      )}
    </div>
  );
}