// src/pages/ClientsPage.tsx
import { useState } from 'react';
import { Plus, Search, SlidersHorizontal } from 'lucide-react';
import { ClientItem, type Client } from '../components/ClientItem';

// Демо-данные из макета
const MOCK_CLIENTS: Client[] = [
    { id: '1', name: 'Анна Иванова', isRegular: true, source: 'Instagram', ordersCount: 12, totalSpent: 58400 },
    { id: '2', name: 'Александр', isRegular: false, source: 'Telegram', ordersCount: 5, totalSpent: 24500 },
    { id: '3', name: 'Екатерина', isRegular: true, source: 'ВКонтакте', ordersCount: 8, totalSpent: 36200 },
    { id: '4', name: 'Мария', isRegular: false, source: 'Телефон', ordersCount: 1, totalSpent: 5300 },
    { id: '5', name: 'Дмитрий', isRegular: true, source: 'Telegram', ordersCount: 3, totalSpent: 18700 },
];

export function ClientsPage() {
    const [activeFilter, setActiveFilter] = useState<'all' | 'regular' | 'new'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Логика фильтрации (для примера)
    const filteredClients = MOCK_CLIENTS.filter((client) => {
        const matchesSearch = client.name.toLowerCase().includes(searchQuery.toLowerCase());
        if (activeFilter === 'regular') return matchesSearch && client.isRegular;
        if (activeFilter === 'new') return matchesSearch && !client.isRegular;
        return matchesSearch;
    });

    return (
        <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
            {/* ================= Header ================= */}
            <header className="flex items-center justify-between">
                <h1 className="text-heading-1 text-text-primary tracking-tight">Клиенты</h1>
                <button className="button button-primary rounded-xl px-4 py-2">
                    <Plus className="h-4 w-4" />
                    Добавить
                </button>
            </header>

            {/* ================= Stats Block ================= */}
            <section className="bg-brand-light rounded-2xl p-5 flex divide-x divide-brand-secondary/20">
                <div className="flex-1 flex flex-col gap-1 items-start pr-4">
                    <div className="text-body-sm text-text-secondary">Всего клиентов</div>
                    <div className="text-display text-text-primary tracking-tight">486</div>
                </div>
                <div className="flex-1 flex flex-col gap-1 items-start pl-5">
                    <div className="text-body-sm text-text-secondary">Постоянных</div>
                    <div className="text-display text-text-primary tracking-tight">128</div>
                </div>
            </section>

            {/* ================= Search ================= */}
            <div className="search">
                <Search className="search-icon h-5 w-5" />
                <input
                    type="search"
                    className="search-input"
                    placeholder="Имя, телефон, никнейм"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            {/* ================= Filters ================= */}
            <section className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                <button
                    onClick={() => setActiveFilter('all')}
                    className={`px-4 py-1.5 rounded-full text-body-md font-medium transition-colors whitespace-nowrap ${activeFilter === 'all'
                            ? 'bg-brand text-white'
                            : 'bg-surface text-text-secondary hover:bg-border'
                        }`}
                >
                    Все
                </button>
                <button
                    onClick={() => setActiveFilter('regular')}
                    className={`px-4 py-1.5 rounded-full text-body-md font-medium transition-colors whitespace-nowrap ${activeFilter === 'regular'
                            ? 'bg-brand text-white'
                            : 'bg-surface text-text-secondary hover:bg-border'
                        }`}
                >
                    Постоянные
                </button>
                <button
                    onClick={() => setActiveFilter('new')}
                    className={`px-4 py-1.5 rounded-full text-body-md font-medium transition-colors whitespace-nowrap ${activeFilter === 'new'
                            ? 'bg-brand text-white'
                            : 'bg-surface text-text-secondary hover:bg-border'
                        }`}
                >
                    Новые
                </button>

                {/* Кнопка расширенных фильтров */}
                <button className="ml-auto shrink-0 flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background text-text-secondary hover:bg-surface transition-colors">
                    <SlidersHorizontal className="h-4 w-4" />
                </button>
            </section>

            {/* ================= Clients List ================= */}
            <section>
                <div className="frame">
                    {filteredClients.length > 0 ? (
                        filteredClients.map((client) => (
                            <ClientItem key={client.id} client={client} />
                        ))
                    ) : (
                        <div className="py-8 text-center text-body-md text-text-secondary">
                            Клиенты не найдены
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}