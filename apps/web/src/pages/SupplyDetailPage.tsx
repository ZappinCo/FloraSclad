import { useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Truck } from 'lucide-react';
import { fetchSupply } from '../api/supplies';
import { BackButton } from '../components/BackButton';

export function SupplyDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const supplyId = Number(id);

  const { data: supply, isLoading, isError } = useQuery({
    queryKey: ['supply', supplyId],
    queryFn: () => fetchSupply(supplyId),
    enabled: Number.isFinite(supplyId) && supplyId > 0,
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-body-md text-text-secondary">
        Загрузка…
      </div>
    );
  }

  if (isError || !supply) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p className="text-body-md text-text-primary">Поставка не найдена</p>
        <button
          className="button button-primary"
          onClick={() => navigate('/supplies')}
        >
          К поставкам
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Поставка #{supply.id}</h1>
          <p className="text-body-sm text-text-secondary">
            {new Date(supply.receivedAt).toLocaleDateString('ru-RU')}
            {supply.supplier && ` • ${supply.supplier}`}
          </p>
        </div>
      </header>

      <div className="frame flex flex-col p-4 mb-4">
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary">Сумма товаров</span>
          <span>{supply.totalItemsCost} ₽</span>
        </div>
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary flex items-center gap-1.5">
            <Truck className="h-4 w-4" />
            Доставка
          </span>
          <span>{supply.deliveryCost} ₽</span>
        </div>
        <hr className="border-border/60 my-2" />
        <div className="flex justify-between text-heading-3">
          <span>Итого</span>
          <span className="text-brand">{supply.totalCost} ₽</span>
        </div>
      </div>

      <h2 className="text-heading-3 mb-2">Позиции</h2>
      <div className="flex flex-col gap-2">
        {supply.items.map((i) => (
          <div key={i.id} className="frame p-4">
            <div className="flex justify-between mb-1">
              <span className="text-body-md font-semibold text-text-primary">
                {i.productName}
              </span>
              <span className="text-body-md">
                {i.quantity} × {i.basePriceBuy} ₽
              </span>
            </div>
            <div className="text-body-sm text-text-secondary">
              Доставка: +{i.deliveryCostPerUnit} ₽/шт → себестоимость{' '}
              <span className="font-medium text-text-primary">
                {i.priceBuy} ₽
              </span>
              {' • '}
              продажа {i.priceSell} ₽
              {i.expiryDate && ` • годен до ${i.expiryDate}`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}