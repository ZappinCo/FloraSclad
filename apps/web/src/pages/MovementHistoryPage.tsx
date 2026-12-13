import { useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
} from 'lucide-react';
import {
  MOVEMENT_TYPE_LABELS,
  type StockMovement,
  type StockMovementType,
} from '@flora/shared';
import { BackButton } from '../components/BackButton';
import { fetchProduct } from '../api/products';
import { useProductMovements } from '../hooks/useProductMovements';

export function MovementHistoryPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);

  const { data: product } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => fetchProduct(productId),
    enabled: Number.isFinite(productId) && productId > 0,
  });

  const { data: movements = [], isLoading, isError } =
    useProductMovements(productId);

  if (isError) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p>Не удалось загрузить историю</p>
        <button
          className="button button-primary"
          onClick={() => navigate(-1)}
        >
          Назад
        </button>
      </div>
    );
  }

  const grouped = groupByDate(movements);

  return (
    <div className="mx-auto max-w-2xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div className="min-w-0">
          <h1 className="text-heading-1 text-brand truncate">
            История движения
          </h1>
          {product && (
            <p className="text-body-sm text-text-secondary truncate">
              {product.name}
            </p>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="py-8 text-center text-body-md text-text-secondary">
          Загрузка…
        </div>
      ) : movements.length === 0 ? (
        <div className="frame py-8 text-center text-body-md text-text-secondary">
          Движений пока не было
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {grouped.map(({ dateLabel, items }) => (
            <section key={dateLabel} className="flex flex-col gap-2">
              <h2 className="text-body-sm font-medium text-text-secondary px-1 capitalize">
                {dateLabel}
              </h2>
              <div className="frame">
                {items.map((m) => (
                  <MovementRow key={m.id} movement={m} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function MovementRow({ movement }: { movement: StockMovement }) {
  const isIncoming = movement.quantity > 0;

  const colors: Record<
    StockMovementType,
    { icon: React.ReactNode; bg: string; text: string }
  > = {
    receipt: {
      icon: <ArrowDown className="h-4 w-4" />,
      bg: 'bg-completed-bg',
      text: 'text-completed-text',
    },
    write_off: {
      icon: <ArrowUp className="h-4 w-4" />,
      bg: 'bg-cancelled-bg',
      text: 'text-cancelled-text',
    },
    sale: {
      icon: <ArrowUp className="h-4 w-4" />,
      bg: 'bg-delivery-bg',
      text: 'text-delivery-text',
    },
    inventory_shortage: {
      icon: <ArrowUp className="h-4 w-4" />,
      bg: 'bg-cancelled-bg',
      text: 'text-cancelled-text',
    },
    inventory_surplus: {
      icon: <ArrowDown className="h-4 w-4" />,
      bg: 'bg-completed-bg',
      text: 'text-completed-text',
    },
  };

  const c = colors[movement.type] ?? colors.receipt;

  const time = new Date(movement.createdAt).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${c.bg} ${c.text}`}
        >
          {c.icon}
        </div>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-body-md font-semibold text-text-primary">
              {MOVEMENT_TYPE_LABELS[movement.type]}
            </span>
            <span className="text-body-sm text-text-secondary">{time}</span>
          </div>
          {movement.reason && (
            <span className="text-body-sm text-text-secondary truncate">
              {movement.reason}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0 ml-2">
        <span
          className={`text-body-md font-semibold ${
            isIncoming ? 'text-completed-text' : 'text-cancelled-text'
          }`}
        >
          {isIncoming ? '+' : ''}
          {movement.quantity} шт
        </span>
        {movement.priceBuy != null && (
          <span className="text-body-sm text-text-secondary">
            {movement.priceBuy} ₽/шт
          </span>
        )}
      </div>
    </div>
  );
}

function groupByDate(
  movements: StockMovement[],
): Array<{ dateLabel: string; items: StockMovement[] }> {
  const map = new Map<string, StockMovement[]>();

  for (const m of movements) {
    const d = new Date(m.createdAt);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const dayStr = d.toDateString();
    let label: string;
    if (dayStr === today.toDateString()) {
      label = 'Сегодня';
    } else if (dayStr === yesterday.toDateString()) {
      label = 'Вчера';
    } else {
      label = d.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }

    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(m);
  }

  return Array.from(map.entries()).map(([dateLabel, items]) => ({
    dateLabel,
    items,
  }));
}