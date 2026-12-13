import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, Search, User } from 'lucide-react';
import type { ClientListItem } from '@flora/shared';
import { useClients, useClientsStats } from '../hooks/useClients';
import { ClientFormModal } from '../components/ClientFormModal';

type Filter = 'all' | 'regular' | 'new';

export function ClientsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const { data: clients = [], isLoading } = useClients({
    filter,
    q: searchQuery,
  });
  const { data: stats } = useClientsStats();

  return (
    <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <h1 className="text-heading-1 text-text-primary tracking-tight">Клиенты</h1>
        <button
          className="button button-primary rounded-xl px-4 py-2"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="h-4 w-4" />
          Добавить
        </button>
      </header>

      <section className="bg-brand-light rounded-2xl p-5 flex divide-x divide-brand-secondary/20">
        <div className="flex-1 flex flex-col gap-1 items-start pr-4">
          <div className="text-body-sm text-text-secondary">Всего клиентов</div>
          <div className="text-display text-text-primary tracking-tight">
            {stats?.total ?? 0}
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-1 items-start pl-5">
          <div className="text-body-sm text-text-secondary">Постоянных</div>
          <div className="text-display text-text-primary tracking-tight">
            {stats?.regular ?? 0}
          </div>
        </div>
      </section>

      <div className="search">
        <Search className="search-icon h-5 w-5" />
        <input
          type="search"
          className="search-input"
          placeholder="Имя, телефон, адрес"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <section className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {(
          [
            ['all', 'Все'],
            ['regular', 'Постоянные'],
            ['new', 'Новые'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`px-4 py-1.5 rounded-full text-body-md font-medium transition-colors whitespace-nowrap ${
              filter === value
                ? 'bg-brand text-white'
                : 'bg-surface text-text-secondary hover:bg-border'
            }`}
          >
            {label}
          </button>
        ))}
      </section>

      <section>
        <div className="frame">
          {isLoading ? (
            <div className="py-8 text-center text-body-md text-text-secondary">
              Загрузка…
            </div>
          ) : clients.length === 0 ? (
            <div className="py-8 text-center text-body-md text-text-secondary">
              Клиенты не найдены
            </div>
          ) : (
            clients.map((c) => (
              <ClientRow
                key={c.id}
                client={c}
                onClick={() => navigate(`/clients/${c.id}`)}
              />
            ))
          )}
        </div>
      </section>

      {showCreate && (
        <ClientFormModal
          mode="create"
          onClose={() => setShowCreate(false)}
          onSaved={(client) => {
            setShowCreate(false);
            navigate(`/clients/${client.id}`);
          }}
        />
      )}
    </main>
  );
}

function ClientRow({
  client,
  onClick,
}: {
  client: ClientListItem;
  onClick: () => void;
}) {
  const initials = client.name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-3 border-b border-border last:border-0 cursor-pointer hover:bg-surface/50 transition-colors"
      onClick={onClick}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand text-body-md font-semibold">
        {initials || <User className="h-5 w-5" />}
      </div>

      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-body-md font-semibold text-text-primary truncate">
            {client.name}
          </span>
          {client.isRegular && (
            <span className="badge badge-completed badge-sm">Постоянный</span>
          )}
        </div>
        <div className="text-body-sm text-text-secondary truncate">
          {client.phone || '—'}
          {client.address && ` • ${client.address}`}
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0">
        <span className="text-body-sm text-text-secondary">
          {client.ordersCount}{' '}
          {client.ordersCount === 1
            ? 'заказ'
            : client.ordersCount < 5
              ? 'заказа'
              : 'заказов'}
        </span>
        <span className="text-body-md font-semibold text-brand">
          {client.totalSpent.toLocaleString('ru-RU')} ₽
        </span>
      </div>
    </div>
  );
}