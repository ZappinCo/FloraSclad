// src/pages/MainPage.tsx
import { useNavigate, NavLink } from 'react-router';
import {
  Calendar,
  ChevronRight,
  Coins,
  LogOut,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AppIconName } from '../components/AppIcon';
import { ActionCard } from '../components/ActionCard';
import { useAuth } from '../auth/AuthContext';
import { useOrdersDashboard } from '../hooks/useOrders';
import type { Order } from '@flora/shared';

export function MainPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const { data: dashboard } = useOrdersDashboard();
  const revenue = dashboard?.revenue ?? 0;
  const deliveredCount = dashboard?.deliveredCount ?? 0;
  const upcoming: Order[] = dashboard?.upcoming ?? [];

  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-8">
      {/* ================= Header ================= */}
      <header className="flex flex-col gap-1">
        <div className="flex justify-between">
          <AppIconName name="FloraСклад" />
          <button
            onClick={logout}
            className="rounded-full p-2 text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
            aria-label="Выйти"
            title="Выйти"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 text-text-secondary text-body-md mt-1 capitalize">
          <Calendar className="h-4 w-4" />
          <span>{todayLabel}</span>
        </div>
      </header>

      {/* ================= Revenue Card ================= */}
      <section className="frame-green">
        <div className="flex items-center gap-2 text-text-primary text-body-md">
          <Coins className="h-5 w-5" />
          <span>Выручка сегодня</span>
        </div>
        <div className="text-display text-text-primary tracking-tight">
          {revenue.toLocaleString('ru-RU')} ₽
        </div>
        <hr className="border-brand-secondary/30" />
        <div className="flex items-center gap-2 text-text-primary text-body-md">
          <ShoppingBag className="h-4 w-4" />
          <span>
            Доставлено заказов:{' '}
            <span className="font-semibold">{deliveredCount}</span>
          </span>
        </div>
      </section>

      {/* ================= Upcoming Orders ================= */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-text-primary" />
            <h2 className="text-heading-2 text-text-primary">Ближайшие заказы</h2>
          </div>
          <NavLink
            to="/orders"
            className="text-body-sm text-text-secondary hover:text-brand transition-colors flex items-center gap-1"
          >
            Все заказы <ChevronRight className="h-4 w-4" />
          </NavLink>
        </div>

        <div className="frame">
          {upcoming.length === 0 ? (
            <div className="py-6 text-center text-body-md text-text-secondary">
              На ближайшие 3 часа заказов нет
            </div>
          ) : (
            upcoming.map((order) => {
              const from = new Date(order.deliveryFrom);
              const time = from.toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
              });
              const isOverdue = from < new Date();

              const client =
                order.deliveryType === 'pickup'
                  ? 'Самовывоз'
                  : order.recipientName || 'Без имени';

              const description =
                order.items.length > 1
                  ? `${order.items[0].name} + ещё ${order.items.length - 1}`
                  : order.items[0]?.name || '—';

              return (
                <div
                  key={order.id}
                  onClick={() => navigate(`/orders/${order.id}`)}
                  className="py-3 flex flex-col gap-0.5 first:pt-4 last:pb-4 cursor-pointer hover:bg-surface/50 transition-colors"
                >
                  <div className="flex items-center gap-2 text-body-md font-semibold text-text-primary">
                    <span className={isOverdue ? 'text-cancelled-text' : ''}>
                      {time}
                    </span>
                    <span className="text-text-secondary">•</span>
                    <span>{client}</span>
                    {isOverdue && (
                      <span className="badge badge-cancelled badge-sm">
                        просрочен
                      </span>
                    )}
                  </div>
                  <div className="text-body-md text-text-secondary truncate">
                    {description}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ================= Quick Actions ================= */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 px-1">
          <Zap className="h-5 w-5 text-text-primary" />
          <h2 className="text-heading-2 text-text-primary">Быстрые действия</h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <ActionCard
            to="/orders/new"
            icon={<Plus className="h-8 w-8 text-text-primary" strokeWidth={2} />}
            label="Новый заказ"
            variant="green"
          />
          <ActionCard
            to="/supplies/new"
            icon={<Package className="h-8 w-8 text-text-primary" strokeWidth={2} />}
            label="Приемка"
            variant="beige"
          />
          <ActionCard
            to="/bouquets/new"
            icon={<Sparkles className="h-8 w-8 text-text-primary" strokeWidth={2} />}
            label="Собрать букет"
            variant="beige"
          />
        </div>
      </section>
    </main>
  );
}