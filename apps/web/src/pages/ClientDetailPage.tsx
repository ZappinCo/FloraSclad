import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ExternalLink,
  Flower2,
  Gift,
  Heart,
  Pencil,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  type ClientDateIcon,
  type ClientLink,
} from '@flora/shared';
import {
  addClientDate,
  addClientLink,
  removeClientDate,
  removeClientLink,
} from '../api/clients';
import {
  useClient,
  useClientLinkTypes,
} from '../hooks/useClients';
import { createClientLinkType } from '../api/client-link-types';
import { ClientFormModal } from '../components/ClientFormModal';
import { SearchableSelect, type Option } from '../components/SearchableSelect';

export function ClientDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const clientId = Number(id);

  const { data: client, isLoading, isError } = useClient(clientId);

  const [editOpen, setEditOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="p-6 text-center text-body-md text-text-secondary">
        Загрузка…
      </div>
    );
  }
  if (isError || !client) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p className="text-body-md text-text-primary">Клиент не найден</p>
        <button
          className="button button-primary"
          onClick={() => navigate('/clients')}
        >
          К клиентам
        </button>
      </div>
    );
  }

  const initials = client.name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-1 text-text-primary hover:bg-surface rounded-full transition-colors"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-heading-3 text-text-primary">Карточка клиента</h1>
        </div>
        <button
          onClick={() => setEditOpen(true)}
          className="p-1 text-text-primary hover:bg-surface rounded-full transition-colors"
          aria-label="Редактировать"
        >
          <Pencil className="h-5 w-5" />
        </button>
      </header>

      <section className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand text-heading-1 font-semibold">
          {initials}
        </div>
        <div className="flex flex-col items-start gap-1 min-w-0">
          <h2 className="text-heading-2 text-text-primary tracking-tight truncate">
            {client.name}
          </h2>
          {client.stats.isRegular && (
            <span className="badge badge-completed badge-sm">
              Постоянный клиент
            </span>
          )}
          {client.phone && (
            <span className="text-body-sm text-text-secondary">
              {client.phone}
            </span>
          )}
          <span className="text-body-sm text-text-secondary">
            С нами с{' '}
            {new Date(client.createdAt).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
      </section>

      <section className="bg-brand-light rounded-2xl p-4 grid grid-cols-2 gap-y-4">
        <div className="flex flex-col gap-0.5 border-r border-brand-secondary/20 pr-2">
          <span className="text-body-sm text-text-secondary">Всего заказов</span>
          <span className="text-heading-2 text-text-primary">
            {client.stats.totalOrders}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 pl-4">
          <span className="text-body-sm text-text-secondary">Сумма покупок</span>
          <span className="text-heading-2 text-text-primary">
            {client.stats.totalSpent.toLocaleString('ru-RU')} ₽
          </span>
        </div>
        <div className="flex flex-col gap-0.5 border-r border-brand-secondary/20 pr-2">
          <span className="text-body-sm text-text-secondary">Средний чек</span>
          <span className="text-heading-2 text-text-primary">
            {client.stats.averageCheck.toLocaleString('ru-RU')} ₽
          </span>
        </div>
        <div className="flex flex-col gap-0.5 pl-4">
          <span className="text-body-sm text-text-secondary">Последний заказ</span>
          <span className="text-heading-2 text-text-primary">
            {client.stats.lastOrderDate
              ? new Date(client.stats.lastOrderDate).toLocaleDateString(
                  'ru-RU',
                  { day: 'numeric', month: 'short' },
                )
              : '—'}
          </span>
        </div>
      </section>

      {client.address && (
        <section className="flex flex-col gap-3">
          <h2 className="text-heading-3 text-text-primary">Адрес доставки</h2>
          <div className="frame p-4 text-body-md text-text-primary">
            {client.address}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-3 text-text-primary">Ссылки</h2>
          <button
            onClick={() => setLinkOpen(true)}
            className="flex items-center gap-1 text-body-sm font-medium text-brand hover:opacity-80"
          >
            <Plus className="h-4 w-4" />
            Добавить
          </button>
        </div>
        <div className="frame flex flex-col">
          {client.links.length === 0 ? (
            <div className="py-4 text-center text-body-sm text-text-secondary">
              Ссылок нет
            </div>
          ) : (
            client.links.map((link) => (
              <LinkRow
                key={link.id}
                link={link}
                onRemove={() => {
                  removeClientLink(clientId, link.id).then(() => {
                    queryClient.invalidateQueries({
                      queryKey: ['client', clientId],
                    });
                  });
                }}
              />
            ))
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-3 text-text-primary">Важные даты</h2>
          <button
            onClick={() => setDateOpen(true)}
            className="flex items-center gap-1 text-body-sm font-medium text-brand hover:opacity-80"
          >
            <Plus className="h-4 w-4" />
            Добавить
          </button>
        </div>
        <div className="frame flex flex-col">
          {client.dates.length === 0 ? (
            <div className="py-4 text-center text-body-sm text-text-secondary">
              Дат нет
            </div>
          ) : (
            client.dates.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between py-3 border-b border-border last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-brand">
                    <DateIcon icon={d.iconType} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-body-md font-semibold text-text-primary">
                      {new Date(d.date + 'T12:00:00').toLocaleDateString(
                        'ru-RU',
                        { day: 'numeric', month: 'long' },
                      )}
                    </span>
                    <span className="text-body-sm text-text-secondary">
                      {d.label}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    removeClientDate(clientId, d.id).then(() => {
                      queryClient.invalidateQueries({
                        queryKey: ['client', clientId],
                      });
                    });
                  }}
                  className="p-1.5 text-text-tertiary hover:text-cancelled-text transition-colors rounded-lg"
                  aria-label="Удалить"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {client.comment && (
        <section className="flex flex-col gap-3">
          <h2 className="text-heading-3 text-text-primary">Комментарий</h2>
          <div className="bg-surface rounded-xl p-4 flex gap-3 text-body-md">
            <Heart className="h-5 w-5 shrink-0 text-text-secondary mt-0.5" />
            <p className="text-text-primary leading-relaxed whitespace-pre-wrap">
              {client.comment}
            </p>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-text-primary">История заказов</h2>
        <div className="frame flex flex-col">
          {client.orders.length === 0 ? (
            <div className="py-6 text-center text-body-sm text-text-secondary">
              Заказов ещё не было
            </div>
          ) : (
            client.orders.map((o) => (
              <div
                key={o.id}
                onClick={() => navigate(`/orders/${o.id}`)}
                className="flex items-center justify-between py-3 border-b border-border last:border-0 cursor-pointer hover:bg-surface/50 transition-colors"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-body-md text-text-primary truncate">
                    {o.title}
                  </span>
                  <span className="text-body-sm text-text-secondary">
                    {new Date(o.deliveryFrom).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    • {ORDER_STATUS_LABELS[o.status]}
                  </span>
                </div>
                <span className="text-body-md font-semibold text-brand shrink-0 ml-2">
                  {o.totalCost} ₽
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      <button
        onClick={() => navigate(`/orders/new?clientId=${client.id}`)}
        className="button button-primary w-full py-4 rounded-xl text-button"
      >
        <ShoppingBag className="h-5 w-5" />
        Создать заказ
      </button>

      {editOpen && (
        <ClientFormModal
          mode="edit"
          initial={client}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            queryClient.invalidateQueries({ queryKey: ['client', clientId] });
          }}
        />
      )}

      {linkOpen && (
        <AddLinkModal
          clientId={clientId}
          onClose={() => setLinkOpen(false)}
          onSaved={() => {
            setLinkOpen(false);
            queryClient.invalidateQueries({ queryKey: ['client', clientId] });
          }}
        />
      )}

      {dateOpen && (
        <AddDateModal
          clientId={clientId}
          onClose={() => setDateOpen(false)}
          onSaved={() => {
            setDateOpen(false);
            queryClient.invalidateQueries({ queryKey: ['client', clientId] });
          }}
        />
      )}
    </main>
  );
}

// ============================================================
// Иконка даты
// ============================================================

function DateIcon({ icon }: { icon: ClientDateIcon | null }) {
  switch (icon) {
    case 'gift':
      return <Gift className="h-5 w-5" />;
    case 'heart':
      return <Heart className="h-5 w-5" />;
    case 'flower':
      return <Flower2 className="h-5 w-5" />;
    default:
      return <Calendar className="h-5 w-5" />;
  }
}

// ============================================================
// Строка ссылки
// ============================================================

function LinkRow({
  link,
  onRemove,
}: {
  link: ClientLink;
  onRemove: () => void;
}) {
  const url = buildLinkUrl(link.typeName, link.value);

  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-3 min-w-0">
        {link.typeName.toLowerCase().includes('telegram') && (
          <ExternalLink className="h-5 w-5 text-brand shrink-0" />
        )}
        {link.typeName.toLowerCase().includes('instagram') && (
          <ExternalLink className="h-5 w-5 text-brand shrink-0" />
        )}
        {!link.typeName.toLowerCase().includes('telegram') &&
          !link.typeName.toLowerCase().includes('instagram') && (
            <ExternalLink className="h-5 w-5 text-brand shrink-0" />
          )}
        <div className="flex flex-col min-w-0">
          <span className="text-body-sm text-text-secondary">
            {link.typeName}
          </span>
          <span className="text-body-md text-text-primary truncate">
            {link.value}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-text-tertiary hover:text-brand transition-colors rounded-lg"
            aria-label="Открыть"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
        <button
          onClick={onRemove}
          className="p-1.5 text-text-tertiary hover:text-cancelled-text transition-colors rounded-lg"
          aria-label="Удалить"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function buildLinkUrl(typeName: string, value: string): string | null {
  if (!value) return null;
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }
  const handle = value.replace(/^@/, '');
  const lower = typeName.toLowerCase();
  if (lower.includes('telegram')) return `https://t.me/${handle}`;
  if (lower.includes('instagram')) return `https://instagram.com/${handle}`;
  if (lower === 'vk' || lower.includes('вконтакте')) {
    return `https://vk.com/${handle}`;
  }
  if (lower.includes('whatsapp')) return `https://wa.me/${handle.replace(/\D/g, '')}`;
  return null;
}

// ============================================================
// Модалка: добавить ссылку
// ============================================================

function AddLinkModal({
  clientId,
  onClose,
  onSaved,
}: {
  clientId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: types = [] } = useClientLinkTypes();
  const [typeId, setTypeId] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const typeOptions: Option[] = types.map((t) => ({
    value: String(t.id),
    label: t.name,
  }));

  const mutation = useMutation({
    mutationFn: () =>
      addClientLink(clientId, { typeId: Number(typeId), value: value.trim() }),
    onSuccess: onSaved,
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!typeId) return setError('Выберите тип');
    if (!value.trim()) return setError('Введите значение');
    mutation.mutate();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !mutation.isPending) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl bg-background p-6 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-heading-2 text-text-primary">Новая ссылка</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-text-secondary hover:bg-surface hover:text-text-primary"
            disabled={mutation.isPending}
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="field">
            <span className="field-label">Тип</span>
            <SearchableSelect
              options={typeOptions}
              value={typeId}
              onChange={setTypeId}
              searchable
              creatable
              onCreate={async (label) => {
                try {
                  const created = await createClientLinkType(label);
                  await queryClient.invalidateQueries({
                    queryKey: ['client-link-types'],
                  });
                  return String(created.id);
                } catch (err: any) {
                  if (err?.status === 409) {
                    const existing = types.find(
                      (t) => t.name.toLowerCase() === label.trim().toLowerCase(),
                    );
                    if (existing) return String(existing.id);
                  }
                  throw err;
                }
              }}
              placeholder="Telegram, Instagram, ..."
            />
            <small className="field-hint">
              Введите новый тип + Enter, чтобы создать
            </small>
          </div>

          <label className="field">
            <span className="field-label">Значение</span>
            <input
              className="input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="@username или ссылка"
              disabled={mutation.isPending}
            />
          </label>

          {error && (
            <div className="rounded-xl bg-cancelled-bg px-3 py-2 text-body-sm text-cancelled-text">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="button button-tertiary"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <>
                  <span className="button-loader" /> Добавление…
                </>
              ) : (
                'Добавить'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Модалка: добавить дату
// ============================================================

function AddDateModal({
  clientId,
  onClose,
  onSaved,
}: {
  clientId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [date, setDate] = useState('');
  const [label, setLabel] = useState('');
  const [iconType, setIconType] = useState<ClientDateIcon>('calendar');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      addClientDate(clientId, {
        date,
        label: label.trim(),
        iconType,
      }),
    onSuccess: onSaved,
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!date) return setError('Выберите дату');
    if (!label.trim()) return setError('Введите описание');
    mutation.mutate();
  }

  const icons: Array<{ value: ClientDateIcon; icon: React.ReactNode }> = [
    { value: 'calendar', icon: <Calendar className="h-4 w-4" /> },
    { value: 'gift', icon: <Gift className="h-4 w-4" /> },
    { value: 'heart', icon: <Heart className="h-4 w-4" /> },
    { value: 'flower', icon: <Flower2 className="h-4 w-4" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !mutation.isPending) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl bg-background p-6 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-heading-2 text-text-primary">Новая дата</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-text-secondary hover:bg-surface hover:text-text-primary"
            disabled={mutation.isPending}
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="field">
            <span className="field-label">Дата</span>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={mutation.isPending}
            />
          </label>

          <label className="field">
            <span className="field-label">Описание</span>
            <input
              className="input"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="День рождения мамы"
              disabled={mutation.isPending}
            />
          </label>

          <div className="field">
            <span className="field-label">Иконка</span>
            <div className="flex gap-2">
              {icons.map(({ value, icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setIconType(value)}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                    iconType === value
                      ? 'bg-brand text-white'
                      : 'bg-surface text-text-secondary hover:bg-border'
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-cancelled-bg px-3 py-2 text-body-sm text-cancelled-text">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="button button-tertiary"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <>
                  <span className="button-loader" /> Добавление…
                </>
              ) : (
                'Добавить'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}