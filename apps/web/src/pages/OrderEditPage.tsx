import { useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { OrderForm } from '../components/OrderForm';
import { fetchOrder, updateOrder } from '../api/orders';
import type { UpdateOrderDto } from '@flora/shared';

export function OrderEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);

  const { data: order, isLoading, isError } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => fetchOrder(orderId),
    enabled: Number.isFinite(orderId) && orderId > 0,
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

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">
            Редактирование заказа #{order.id}
          </h1>
          <p className="text-body-md text-text-secondary mt-1">
            Изменения сохранятся в истории
          </p>
        </div>
      </header>

      <OrderForm
        mode="edit"
        initial={order}
        onSubmit={(dto) => updateOrder(order.id, dto as UpdateOrderDto)}
        onSuccess={() => navigate(`/orders/${order.id}`)}
      />
    </div>
  );
}