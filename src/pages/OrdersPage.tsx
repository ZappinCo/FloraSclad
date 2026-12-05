// src/pages/OrdersPage.tsx
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { OrderItem, type Order } from '../components/OrderItem';
import { AppIcon, AppIconName } from '../components/AppIcon';

// Демо-данные на основе скриншота
const MOCK_ORDERS: Order[] = [
    {
        id: '1',
        timeRange: '10:00 – 13:00',
        title: 'Букет из пионовидных роз',
        deliveryType: 'delivery',
        price: 4700,
        status: 'delivered',
        paymentStatus: 'paid',
        image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&q=80&w=200&h=300',
    },
    {
        id: '2',
        timeRange: '13:00 – 15:00',
        title: 'Монобукет из гортензии',
        deliveryType: 'pickup',
        price: 5300,
        status: 'assembled',
        paymentStatus: 'paid',
        image: 'https://images.unsplash.com/photo-1594663652946-0e2e8b2b5b1b?auto=format&fit=crop&q=80&w=200&h=300',
    },
    {
        id: '3',
        timeRange: '16:00 – 18:00',
        title: '25 роз, упаковка',
        deliveryType: 'delivery',
        price: 6500,
        status: 'approved',
        paymentStatus: 'unpaid',
        image: 'https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=200&h=300',
    },
    {
        id: '4',
        timeRange: '18:00 – 20:00',
        title: 'Авторский букет',
        deliveryType: 'delivery',
        price: 5900,
        status: 'assembled',
        paymentStatus: 'paid',
        image: 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&q=80&w=200&h=300',
    },
];

const CALENDAR_DAYS = [
    { day: '28', weekday: 'Сб', count: 3, active: false },
    { day: '29', weekday: 'Вс', count: 8, active: false },
    { day: '30', weekday: 'Пн', count: 12, active: true },
    { day: '1', weekday: 'Вт', count: 6, active: false },
    { day: '2', weekday: 'Ср', count: 4, active: false },
    { day: '3', weekday: 'Чт', count: 7, active: false },
    { day: '4', weekday: 'Пт', count: 5, active: false },
];

export function OrdersPage() {
    return (
        <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
            {/* Шапка */}
            <header className="flex items-center justify-between">
                <AppIconName name='Заказы'/>
                <button className="button button-primary rounded-xl px-4 py-2">
                    <Plus className="h-4 w-4" />
                    Добавить заказ
                </button>
            </header>

            {/* Поиск */}
            <div className="search">
                <Search className="search-icon h-5 w-5" />
                <input
                    type="search"
                    className="search-input"
                    placeholder="Поиск по заказам"
                />
            </div>

            {/* Календарь */}
            <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between px-2">
                    <button className="p-1 text-text-secondary hover:text-text-primary transition">
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <h2 className="text-heading-3 text-text-primary">Ноябрь 2026</h2>
                    <button className="p-1 text-text-secondary hover:text-text-primary transition">
                        <ChevronRight className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {CALENDAR_DAYS.map((d) => (
                        <div
                            key={d.day}
                            className={`flex flex-col items-center justify-center min-w-[56px] py-2 rounded-xl cursor-pointer transition-colors ${d.active
                                    ? 'bg-brand-light text-brand'
                                    : 'bg-surface text-text-primary hover:bg-border'
                                }`}
                        >
                            <span className="text-[10px] font-medium opacity-80">{d.weekday}</span>
                            <span className="text-heading-3 my-0.5">{d.day}</span>
                            <span className="text-[10px] font-medium opacity-80">{d.count}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Список заказов */}
            <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-1">
                    <h2 className="text-heading-2 text-text-primary">30 ноября</h2>
                    <span className="text-body-sm text-text-secondary">12 заказов</span>
                </div>

                <div className="frame">
                    {MOCK_ORDERS.map((order) => (
                        <OrderItem key={order.id} item={order} />
                    ))}
                </div>
            </section>
        </main>
    );
}