import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  Truck,
  Undo2,
  User,
} from 'lucide-react';
import {
  DELIVERY_TYPE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  getOrderDisplayName,
  type OrderStatus,
  type PaymentStatus,
  type UpdateOrderStatusDto,
} from '@flora/shared';
import { fetchOrder, deleteOrder, updateOrderStatus } from '../api/orders';
import { BackButton } from '../components/BackButton';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../auth/AuthContext';

export function OrderDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: order, isLoading, isError } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => fetchOrder(orderId),
    enabled: Number.isFinite(orderId) && orderId > 0,
  });

  const statusMutation = useMutation({
    mutationFn: (dto: UpdateOrderStatusDto) => updateOrderStatus(orderId, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      setActionError(null);
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.removeQueries({ queryKey: ['order', orderId] });
      navigate('/orders', { replace: true });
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
  if (isError || !order) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p>Заказ не найден</p>
        <button
          className="button button-primary"
          onClick={() => navigate('/orders')}
        >
          К заказам
        </button>
      </div>
    );
  }

  const canDelete = user?.role === 'admin';
  const busy = statusMutation.isPending;

  const dateStr = new Date(order.deliveryFrom).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const fromTime = new Date(order.deliveryFrom).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const toTime = new Date(order.deliveryTo).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const setStatus = (status: OrderStatus) => statusMutation.mutate({ status });
  const setPayment = (paymentStatus: PaymentStatus) =>
    statusMutation.mutate({ paymentStatus });

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton />
          <div className="min-w-0">
            <h1 className="text-heading-1 text-brand truncate">
              Заказ {getOrderDisplayName(order)}
            </h1>
            <p className="text-body-sm text-text-secondary">
              {new Date(order.createdAt).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => navigate(`/orders/${order.id}/edit`)}
            className="p-2 text-text-primary hover:bg-surface rounded-full transition-colors"
            aria-label="Редактировать заказ"
            title="Редактировать"
          >
            <Pencil className="h-5 w-5" />
          </button>
          {canDelete && (
            <button
              onClick={() => {
                setActionError(null);
                setConfirmDelete(true);
              }}
              className="p-2 text-text-secondary hover:bg-cancelled-bg hover:text-cancelled-text rounded-full transition-colors"
              aria-label="Удалить заказ"
              title="Удалить"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      {order.imageUrl && (
        <div className="mb-4 overflow-hidden rounded-2xl bg-surface aspect-video">
          <img
            src={order.imageUrl}
            alt={`Заказ ${getOrderDisplayName(order)}`}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Статусы + действия */}
      <div className="frame flex flex-col gap-3 p-4 mb-4">
        <div className="flex flex-wrap gap-2">
          <span
            className={`badge badge-lg ${
              order.status === 'new'
                ? 'badge-new'
                : order.status === 'agreed'
                  ? 'badge-approved'
                  : order.status === 'delivered'
                    ? 'badge-completed'
                    : 'badge-cancelled'
            }`}
          >
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          <span
            className={`badge badge-lg ${
              order.paymentStatus === 'paid' ? 'badge-paid' : 'badge-unpaid'
            }`}
          >
            {PAYMENT_STATUS_LABELS[order.paymentStatus]}
          </span>
          <span className="badge badge-lg badge-neutral gap-1">
            <Truck className="h-3 w-3" />
            {DELIVERY_TYPE_LABELS[order.deliveryType]}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {order.paymentStatus === 'unpaid' && (
            <button
              className="button button-secondary button-sm"
              onClick={() => setPayment('paid')}
              disabled={busy}
            >
              Отметить оплату
            </button>
          )}
          {order.paymentStatus === 'paid' && order.status !== 'delivered' && (
            <button
              className="button button-ghost button-sm"
              onClick={() => setPayment('unpaid')}
              disabled={busy}
            >
              Снять оплату
            </button>
          )}

          {order.status === 'new' && (
            <button
              className="button button-primary button-sm"
              onClick={() => setStatus('agreed')}
              disabled={busy}
            >
              <CheckCircle2 className="h-4 w-4" />
              Согласовать
            </button>
          )}
          {order.status === 'agreed' && (
            <>
              <button
                className="button button-primary button-sm"
                onClick={() => setStatus('delivered')}
                disabled={busy}
              >
                <CheckCircle2 className="h-4 w-4" />
                Доставлен
              </button>
              <button
                className="button button-ghost button-sm"
                onClick={() => setStatus('new')}
                disabled={busy}
              >
                <Undo2 className="h-4 w-4" />
                Вернуть в новые
              </button>
            </>
          )}
          {order.status !== 'cancelled' && order.status !== 'delivered' && (
            <button
              className="button button-danger button-sm"
              onClick={() => setStatus('cancelled')}
              disabled={busy}
            >
              Отменить
            </button>
          )}
        </div>

        {actionError && (
          <div className="rounded-lg bg-cancelled-bg px-3 py-2 text-body-sm text-cancelled-text">
            {actionError}
          </div>
        )}
      </div>

      {/* Состав */}
      <h2 className="text-heading-3 mb-2">Состав</h2>
      <div className="flex flex-col gap-2 mb-4">
        {order.items.map((i) => {
          const canOpenBouquet = i.bouquetId != null;
          return (
            <div
              key={i.id}
              className={`frame flex items-center justify-between p-3 ${
                canOpenBouquet
                  ? 'cursor-pointer hover:bg-surface/50 transition-colors'
                  : ''
              }`}
              onClick={
                canOpenBouquet
                  ? () => navigate(`/bouquets/${i.bouquetId}`)
                  : undefined
              }
              title={canOpenBouquet ? 'Открыть карточку букета' : undefined}
            >
              <div className="flex flex-col min-w-0">
                <span className="text-body-md text-text-primary font-medium truncate">
                  {i.name}
                </span>
                <span className="text-body-sm text-text-secondary">
                  {i.quantity} × {i.pricePerUnit} ₽
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-body-md font-semibold text-text-primary">
                  {i.lineTotal} ₽
                </span>
                {canOpenBouquet && (
                  <ChevronRight className="h-4 w-4 text-text-tertiary" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Получатель и доставка */}
      <div className="frame flex flex-col gap-3 p-4 mb-4">
        <h2 className="text-heading-3 text-text-primary">Получатель</h2>
        {order.recipientName || order.recipientPhone ? (
          <>
            <div className="flex items-center gap-2 text-body-md">
              <User className="h-4 w-4 text-text-secondary" />
              {order.recipientName || '—'}
            </div>
            <div className="flex items-center gap-2 text-body-md">
              <Phone className="h-4 w-4 text-text-secondary" />
              {order.recipientPhone || '—'}
            </div>
          </>
        ) : (
          <div className="text-body-md text-text-tertiary">
            Не указан — можно заполнить позже
          </div>
        )}

        <hr className="border-border/60" />

        <h2 className="text-heading-3 text-text-primary">Доставка</h2>
        <div className="flex items-center gap-2 text-body-md">
          <Truck className="h-4 w-4 text-text-secondary" />
          {DELIVERY_TYPE_LABELS[order.deliveryType]}
        </div>
        {order.address ? (
          <div className="flex items-center gap-2 text-body-md">
            <MapPin className="h-4 w-4 text-text-secondary" />
            {order.address}
          </div>
        ) : (
          <div className="text-body-sm text-text-tertiary">
            Адрес не указан
          </div>
        )}
        <div className="flex items-center gap-2 text-body-md">
          <Calendar className="h-4 w-4 text-text-secondary" />
          {dateStr}, {fromTime}–{toTime}
        </div>
      </div>

      {/* Итого */}
      <div className="frame flex flex-col gap-2 p-4 mb-4">
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary">Товары</span>
          <span className="text-text-primary">{order.itemsTotal} ₽</span>
        </div>
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary">Доставка</span>
          <span className="text-text-primary">{order.deliveryCost} ₽</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary">
              Скидка {order.discountName} ({order.discountPercent}%)
            </span>
            <span className="text-cancelled-text">
              −{order.discountAmount} ₽
            </span>
          </div>
        )}
        <hr className="border-border/60" />
        <div className="flex justify-between text-heading-2">
          <span className="text-text-primary">Итого</span>
          <span className="text-brand">{order.totalCost} ₽</span>
        </div>
      </div>

      {order.note && (
        <div className="frame flex flex-col gap-2 p-4 mb-4">
          <h2 className="text-heading-3 text-text-primary">Примечание</h2>
          <p className="text-body-md text-text-secondary whitespace-pre-wrap">
            {order.note}
          </p>
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Удалить заказ?"
          description={
            <>
              Заказ <strong>{getOrderDisplayName(order)}</strong>
              {order.recipientName && (
                <>
                  {' '}для <strong>{order.recipientName}</strong>
                </>
              )}{' '}
              будет удалён безвозвратно.
            </>
          }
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