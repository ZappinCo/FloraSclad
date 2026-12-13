// src/pages/OrdersPage.tsx
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  DELIVERY_TYPE_LABELS,
  type Order,
} from '@flora/shared';
import { useOrders, useOrdersCalendar } from '../hooks/useOrders';
import { AppIconName } from '../components/AppIcon';

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Локальная полночь и конец дня → ISO (учёт TZ клиента) */
function startOfDayIso(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

function endOfDayIso(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

function getTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function OrdersPage() {
  const navigate = useNavigate();
  const timezone = useMemo(() => getTimezone(), []);

  // Сегодня — по умолчанию выбрано
  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string | null>(todayStr);
  const [weekOffset, setWeekOffset] = useState(0);

  // ---- 7 дней для календаря ----
  const days = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() + weekOffset * 7 - 1);

    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return {
        date: toLocalDateStr(d),
        weekday: d.toLocaleDateString('ru-RU', { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday: toLocalDateStr(d) === todayStr,
      };
    });
  }, [weekOffset, todayStr]);

  // ---- Календарь: счётчики по дням (серверная агрегация) ----
  const calendarRange = useMemo(() => {
    const first = days[0].date;
    const last = days[days.length - 1].date;
    return {
      from: startOfDayIso(first),
      to: endOfDayIso(last),
    };
  }, [days]);

  const { data: calendar = [] } = useOrdersCalendar({
    from: calendarRange.from,
    to: calendarRange.to,
    timezone,
  });

  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of calendar) map.set(row.date, row.count);
    return map;
  }, [calendar]);

  // ---- Список заказов: серверный фильтр по дате ----
  const ordersParams = useMemo(() => {
    if (!selectedDate) return {}; // «Все заказы» — без фильтра
    return {
      from: startOfDayIso(selectedDate),
      to: endOfDayIso(selectedDate),
    };
  }, [selectedDate]);

  const { data: orders = [], isLoading } = useOrders(ordersParams);

  // ---- Заголовок месяца над календарём ----
  const monthLabel = useMemo(() => {
    const first = new Date(days[0].date + 'T12:00:00');
    const last = new Date(days[days.length - 1].date + 'T12:00:00');
    if (
      first.getMonth() === last.getMonth() &&
      first.getFullYear() === last.getFullYear()
    ) {
      return first.toLocaleDateString('ru-RU', {
        month: 'long',
        year: 'numeric',
      });
    }
    return `${first.toLocaleDateString('ru-RU', { month: 'short' })} – ${last.toLocaleDateString('ru-RU', { month: 'short', year: 'numeric' })}`;
  }, [days]);

  const selectedDateLabel = useMemo(() => {
    if (!selectedDate) return '';
    return new Date(selectedDate + 'T12:00:00').toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
    });
  }, [selectedDate]);

  function jumpToToday() {
    setSelectedDate(todayStr);
    setWeekOffset(0);
  }

  const isOnToday = weekOffset === 0 && selectedDate === todayStr;

  return (
    <main className="mx-auto max-w-2xl p-5 pb-24 flex flex-col gap-4">
      {/* Шапка */}
      <header className="flex items-center justify-between">
        <AppIconName name="Заказы" />
        <button
          className="button button-primary rounded-xl px-4 py-2"
          onClick={() => navigate('/orders/new')}
        >
          <Plus className="h-4 w-4" />
          Добавить заказ
        </button>
      </header>

      {/* Календарь */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1 text-text-secondary hover:text-text-primary transition"
              aria-label="Предыдущая неделя"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="text-heading-3 text-text-primary capitalize min-w-[140px] text-center">
              {monthLabel}
            </h2>
            <button
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1 text-text-secondary hover:text-text-primary transition"
              aria-label="Следующая неделя"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <button
            onClick={jumpToToday}
            className={`text-body-sm px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              isOnToday
                ? 'bg-brand-light text-brand font-medium'
                : 'bg-surface text-text-secondary hover:bg-border'
            }`}
          >
            Сегодня
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const isSelected = selectedDate === d.date;
            const count = countByDate.get(d.date) ?? 0;
            return (
              <button
                key={d.date}
                onClick={() => setSelectedDate(isSelected ? null : d.date)}
                className={`flex flex-col items-center justify-center py-2 rounded-xl transition-colors ${
                  isSelected
                    ? 'bg-brand text-white'
                    : d.isToday
                      ? 'bg-brand-light text-brand'
                      : 'bg-surface text-text-primary hover:bg-border'
                }`}
              >
                <span className="text-[10px] font-medium opacity-80">
                  {d.weekday}
                </span>
                <span className="text-heading-3 my-0.5">{d.dayNum}</span>
                <span className="text-[10px] font-medium opacity-80">
                  {count > 0 ? count : '—'}
                </span>
              </button>
            );
          })}
        </div>

        {selectedDate && (
          <div className="flex items-center justify-between px-1 text-body-sm">
            <span className="text-text-secondary">
              {orders.length}{' '}
              {orders.length === 1
                ? 'заказ'
                : orders.length < 5
                  ? 'заказа'
                  : 'заказов'}{' '}
              на {selectedDateLabel}
            </span>
            <button
              onClick={() => setSelectedDate(null)}
              className="text-brand hover:opacity-80"
            >
              Все заказы
            </button>
          </div>
        )}
      </section>

      {/* Список */}
      <section className="flex flex-col gap-2">
        {isLoading ? (
          <div className="py-8 text-center text-body-md text-text-secondary">
            Загрузка…
          </div>
        ) : orders.length === 0 ? (
          <div className="frame py-8 text-center text-body-md text-text-secondary">
            {selectedDate ? 'На эту дату заказов нет' : 'Заказов нет'}
          </div>
        ) : (
          orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              onClick={() => navigate(`/orders/${order.id}`)}
            />
          ))
        )}
      </section>
    </main>
  );
}

function OrderRow({ order, onClick }: { order: Order; onClick: () => void }) {
  const d = new Date(order.deliveryFrom);
  const fromTime = d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const toTime = new Date(order.deliveryTo).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });

  const statusClass = {
    new: 'badge-new',
    agreed: 'badge-approved',
    delivered: 'badge-completed',
    cancelled: 'badge-cancelled',
  }[order.status];

  const paymentClass =
    order.paymentStatus === 'paid' ? 'badge-paid' : 'badge-unpaid';

  return (
    <div
      className="frame grid grid-cols-[auto_1fr_auto] items-center gap-3 p-3 cursor-pointer hover:bg-surface transition-colors"
      onClick={onClick}
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
        {order.imageUrl ? (
          <img
            src={order.imageUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-text-tertiary">
            <ShoppingCart className="h-6 w-6" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-body-md font-semibold text-text-primary">
            Заказ #{order.id}
          </span>
          <span className={`badge ${statusClass} badge-sm`}>
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          <span className={`badge ${paymentClass} badge-sm`}>
            {PAYMENT_STATUS_LABELS[order.paymentStatus]}
          </span>
          <span className="badge badge-neutral badge-sm gap-1">
            <Truck className="h-3 w-3" />
            {DELIVERY_TYPE_LABELS[order.deliveryType]}
          </span>
        </div>
        <div className="text-body-sm text-text-secondary truncate">
          {order.recipientName || '—'} • {order.recipientPhone || '—'}
        </div>
        <div className="text-body-sm text-text-secondary truncate">
          {dateStr}, {fromTime}–{toTime}
          {order.address && ` • ${order.address}`}
        </div>
      </div>

      <span className="text-heading-3 text-brand whitespace-nowrap">
        {order.totalCost} ₽
      </span>
    </div>
  );
}