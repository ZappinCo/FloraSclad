// src/pages/MainPage.tsx
import {
    Calendar,
    ChevronRight,
    Coins,
    ShoppingBag,
    Zap,
    Plus,
    Package,
    LogOut,
    Sparkles,
} from 'lucide-react';
import { NavLink } from 'react-router';
import { AppIconName } from '../components/AppIcon';
import { ActionCard } from '../components/ActionCard'; // <-- Импорт нового компонента
import { useAuth } from '../auth/AuthContext';

export function MainPage() {
    const { logout } = useAuth();
    const upcomingOrders = [
        { time: '10:30', client: 'Анна', description: 'Букет из пионовидных роз' },
        { time: '13:00', client: 'Ирина', description: 'Монобукет из хризантем' },
        { time: '18:00', client: 'Самовывоз', description: 'Авторский букет' },
    ];

    return (
        <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-8">
            {/* Header */}
            <header className="flex flex-col gap-1">
                <div className="flex justify-between">
                    <AppIconName name='FloraСклад' />
                    <button
                        onClick={logout}
                        className="rounded-full p-2 text-text-secondary transition-colors hover:bg-surface hover:text-text-primary"
                        aria-label="Выйти"
                        title="Выйти"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>

                </div>

                <div className="flex items-center gap-2 text-text-secondary text-body-md mt-1">
                    <Calendar className="h-4 w-4" />
                    <span>Понедельник, 30 ноября</span>
                </div>

            </header>

            {/* Revenue Card */}
            <section className="frame-green">
                <div className="flex items-center gap-2 text-text-primary text-body-md">
                    <Coins className="h-5 w-5" />
                    <span>Выручка сегодня</span>
                </div>
                <div className="text-display text-text-primary tracking-tight">
                    18 450 ₽
                </div>
                <hr className="border-brand-secondary/30" />
                <div className="flex items-center gap-2 text-text-primary text-body-md">
                    <ShoppingBag className="h-4 w-4" />
                    <span>Заказов: <span className="font-semibold">12</span></span>
                </div>
            </section>

            {/* Upcoming Orders */}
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
                    {upcomingOrders.map((order, index) => (
                        <div key={index} className="py-3 flex flex-col gap-0.5 first:pt-4 last:pb-4">
                            <div className="text-body-md font-semibold text-text-primary">
                                {order.time} • {order.client}
                            </div>
                            <div className="text-body-md text-text-secondary">
                                {order.description}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Quick Actions */}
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