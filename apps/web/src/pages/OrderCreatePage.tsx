import { useNavigate, useSearchParams } from 'react-router';
import { BackButton } from '../components/BackButton';
import { OrderForm } from '../components/OrderForm';
import { createOrder } from '../api/orders';
import type { CreateOrderDto } from '@flora/shared';

export function OrderCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialClientId = searchParams.get('clientId') ?? '';

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Новый заказ</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Сборка, оплата, доставка
          </p>
        </div>
      </header>

      <OrderForm
        mode="create"
        initialClientId={initialClientId}
        onSubmit={(dto) => createOrder(dto as CreateOrderDto)}
        onSuccess={(order) => navigate(`/orders/${order.id}`)}
      />
    </div>
  );
}