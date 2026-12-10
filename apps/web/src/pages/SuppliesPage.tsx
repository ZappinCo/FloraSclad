import { useNavigate } from 'react-router';
import { Plus, Truck } from 'lucide-react';
import { useSupplies } from '../hooks/useSupplies';
import { BackButton } from '../components/BackButton';

export function SuppliesPage() {
  const navigate = useNavigate();
  const { data: supplies = [], isLoading } = useSupplies();

  return (
    <div className="mx-auto max-w-5xl p-5 pb-24">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BackButton />
          <h1 className="text-heading-1 text-brand">Поставки</h1>
        </div>
        <button
          className="button button-primary"
          onClick={() => navigate('/supplies/new')}
        >
          <Plus className="h-4 w-4" />
          Новая поставка
        </button>
      </header>

      {isLoading ? (
        <div className="py-8 text-center text-body-md text-text-secondary">
          Загрузка…
        </div>
      ) : supplies.length === 0 ? (
        <div className="frame py-8 text-center text-body-md text-text-secondary">
          Поставок пока нет. Создайте первую — нажмите «Новая поставка».
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {supplies.map((s) => (
            <div key={s.id} className="frame flex flex-col p-4">
              {/* Заголовок поставки */}
              <div className="flex items-center justify-between gap-4 mb-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="text-body-md font-semibold text-text-primary">
                        Поставка #{s.id}
                      </span>
                      <span className="text-body-sm text-text-secondary">
                        {new Date(s.receivedAt).toLocaleDateString('ru-RU', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="text-body-sm text-text-secondary">
                      {s.supplier || 'Без поставщика'}
                      {s.note && ` • ${s.note}`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end text-body-sm">
                  <div className="text-text-secondary">
                    Доставка: {s.deliveryCost} ₽
                  </div>
                  <div className="text-heading-3 text-brand">
                    Итого: {s.totalCost} ₽
                  </div>
                </div>
              </div>

              {/* Таблица позиций */}
              <div className="overflow-x-auto">
                <table className="w-full text-body-sm">
                  <thead>
                    <tr className="border-b border-border text-text-secondary">
                      <th className="text-left py-2 pr-3 font-medium">Товар</th>
                      <th className="text-right py-2 px-3 font-medium">
                        Кол-во
                      </th>
                      <th className="text-right py-2 px-3 font-medium">
                        Закупка / шт
                      </th>
                      <th className="text-right py-2 px-3 font-medium">
                        Продажа / шт
                      </th>
                      <th className="text-right py-2 pl-3 font-medium hidden sm:table-cell">
                        Срок до
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.items.map((i) => (
                      <tr
                        key={i.id}
                        className="border-b border-border/40 last:border-0"
                      >
                        <td className="py-2 pr-3 text-text-primary">
                          {i.productName}
                        </td>
                        <td className="py-2 px-3 text-right text-text-primary">
                          {i.quantity}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <div className="flex flex-col items-end">
                            <span className="text-text-primary">
                              {i.priceBuy} ₽
                            </span>
                            {i.deliveryCostPerUnit > 0 && (
                              <span className="text-[10px] text-text-tertiary">
                                из них {i.deliveryCostPerUnit} ₽ доставка
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-right text-text-primary font-medium">
                          {i.priceSell} ₽
                        </td>
                        <td className="py-2 pl-3 text-right text-text-secondary hidden sm:table-cell">
                          {i.expiryDate || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}