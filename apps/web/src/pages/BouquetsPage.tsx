import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, Sparkles, Undo2, CheckCircle2 } from 'lucide-react';
import {
  BOUQUET_TYPE_LABELS,
  type BouquetDocument,
  type BouquetFilter,
} from '@flora/shared';
import { useBouquets } from '../hooks/useBouquets';
import { BackButton } from '../components/BackButton';

const FILTERS: Array<{ value: BouquetFilter; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'shop_window', label: 'Витрина' },
  { value: 'order', label: 'К заказу' },
  { value: 'not_agreed', label: 'Не согласованы' },
  { value: 'empty', label: 'Пустые' },
];

export function BouquetsPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<BouquetFilter>('all');
  const { data: bouquets = [], isLoading } = useBouquets(filter);

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BackButton />
          <h1 className="text-heading-1 text-brand">Букеты</h1>
        </div>
        <button
          className="button button-primary"
          onClick={() => navigate('/bouquets/new')}
        >
          <Plus className="h-4 w-4" />
          Собрать
        </button>
      </header>

      <div className="mb-4 flex gap-2 overflow-x-auto scrollbar-hide">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-body-sm font-medium whitespace-nowrap transition-colors ${
              filter === f.value
                ? 'bg-brand text-white'
                : 'bg-surface text-text-secondary hover:bg-border'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-body-md text-text-secondary">
          Загрузка…
        </div>
      ) : bouquets.length === 0 ? (
        <div className="frame py-8 text-center text-body-md text-text-secondary">
          Букетов нет
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {bouquets.map((b) => (
            <BouquetRow
              key={b.id}
              bouquet={b}
              onClick={() => navigate(`/bouquets/${b.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BouquetRow({
  bouquet,
  onClick,
}: {
  bouquet: BouquetDocument;
  onClick: () => void;
}) {
  const isDisassembled = bouquet.disassembledAt !== null;
  const isEmpty = bouquet.items.length === 0;
  const isOrderNotAgreed =
    bouquet.type === 'order' && bouquet.status === 'not_agreed';

  return (
    <div
      className={`frame grid grid-cols-[1fr_auto] items-center gap-3 p-3 cursor-pointer hover:bg-surface transition-colors ${
        isDisassembled ? 'opacity-70' : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
          {bouquet.imageUrl ? (
            <img
              src={bouquet.imageUrl}
              alt={bouquet.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : bouquet.referenceUrl ? (
            <img
              src={bouquet.referenceUrl}
              alt={bouquet.name}
              className="h-full w-full object-cover opacity-80"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-tertiary">
              <Sparkles className="h-6 w-6" />
            </div>
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-body-md font-semibold text-text-primary truncate">
              {bouquet.name}
            </span>
            <span
              className={`badge badge-sm ${
                bouquet.type === 'shop_window'
                  ? 'badge-neutral'
                  : 'badge-approved'
              }`}
            >
              {BOUQUET_TYPE_LABELS[bouquet.type]}
            </span>
            {isOrderNotAgreed && !isEmpty && (
              <span className="badge badge-assembled badge-sm">
                Не согласован
              </span>
            )}
            {isOrderNotAgreed && isEmpty && (
              <span className="badge badge-cancelled badge-sm">Пустой</span>
            )}
            {bouquet.isSold && (
              <span className="badge badge-completed badge-sm gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Продан
              </span>
            )}
            {isDisassembled && (
              <span className="badge badge-cancelled badge-sm gap-1">
                <Undo2 className="h-3 w-3" />
                разобран
              </span>
            )}
          </div>
          <div className="text-body-sm text-text-secondary">
            {bouquet.items.length} поз.
            {bouquet.requestedPrice != null &&
              ` • клиент: ${bouquet.requestedPrice} ₽`}
            {' • '}
            {new Date(bouquet.createdAt).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'short',
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end">
        <span className="text-heading-3 text-brand">
          {bouquet.totalCost} ₽
        </span>
        {bouquet.workCost > 0 && (
          <span className="text-body-sm text-text-secondary">
            работа {bouquet.workCost} ₽
          </span>
        )}
      </div>
    </div>
  );
}