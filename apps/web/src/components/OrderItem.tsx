// src/components/OrderItem.tsx
import { ChevronRight, Truck, ShoppingBag, Check, X } from 'lucide-react';

export interface Order {
  id: string;
  timeRange: string;
  title: string;
  deliveryType: 'delivery' | 'pickup';
  price: number;
  status: 'delivered' | 'assembled' | 'approved' | 'new' | 'cancelled';
  paymentStatus: 'paid' | 'unpaid' | 'partial';
  image: string;
}

const statusConfig = {
  new: { label: 'Новый', class: 'badge-new' },
  assembled: { label: 'Собран', class: 'badge-assembled' },
  approved: { label: 'Согласован', class: 'badge-approved' },
  delivered: { label: 'Доставлен', class: 'badge-completed' },
  cancelled: { label: 'Отменён', class: 'badge-cancelled' },
};

const paymentConfig = {
  paid: { label: 'Оплачен', class: 'badge-paid', icon: <Check className="h-3 w-3" /> },
  unpaid: { label: 'Не оплачен', class: 'badge-unpaid', icon: <X className="h-3 w-3" /> },
  partial: { label: 'Частично', class: 'badge-partial', icon: null },
};

export function OrderItem({ item }: { item: Order }) {
  const status = statusConfig[item.status];
  const payment = paymentConfig[item.paymentStatus];

  return (
    <div className="flex gap-4 py-4 first:pt-5 last:pb-5">
      {/* Фото букета */}
      <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
        <img 
          src={item.image} 
          alt={item.title} 
          className="h-full w-full object-cover"
        />
      </div>

      {/* Основная информация */}
      <div className="flex flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <div className="text-body-md font-semibold text-text-primary">
              {item.timeRange}
            </div>
            <div className="text-body-sm text-text-secondary line-clamp-1">
              {item.title}
            </div>
            
            {/* Доставка / Самовывоз */}
            <div className="flex items-center gap-1.5 text-body-xs text-text-secondary mt-1">
              {item.deliveryType === 'delivery' ? (
                <>
                  <Truck className="h-3.5 w-3.5" />
                  <span>Доставка</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Самовывоз</span>
                </>
              )}
            </div>
          </div>
          
          {/* Статус заказа */}
          <span className={`badge ${status.class} shrink-0`}>
            {status.label}
          </span>
        </div>

        {/* Цена и оплата */}
        <div className="flex items-end justify-between mt-3">
          <div className="text-heading-3 text-text-primary">
            {item.price.toLocaleString('ru-RU')} ₽
          </div>
          <span className={`badge ${payment.class} flex gap-1`}>
            {payment.icon}
            {payment.label}
          </span>
        </div>
      </div>

      {/* Иконка "Подробнее" */}
      <div className="flex items-center">
        <ChevronRight className="h-5 w-5 text-text-tertiary" />
      </div>
    </div>
  );
}