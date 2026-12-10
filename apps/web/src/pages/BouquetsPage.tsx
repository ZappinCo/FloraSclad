import { useNavigate } from 'react-router';
import { Plus, Sparkles, Undo2 } from 'lucide-react';
import { useBouquets } from '../hooks/useBouquets';
import { BackButton } from '../components/BackButton';

export function BouquetsPage() {
  const navigate = useNavigate();
  const { data: bouquets = [], isLoading } = useBouquets();

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center justify-between">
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

      {isLoading ? (
        <div className="py-8 text-center text-body-md text-text-secondary">
          Загрузка…
        </div>
      ) : bouquets.length === 0 ? (
        <div className="frame py-8 text-center text-body-md text-text-secondary">
          Букетов пока нет. Нажмите «Собрать», чтобы создать первый.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {bouquets.map((b) => {
            const isDisassembled = b.disassembledAt !== null;
            return (
              <div
                key={b.id}
                className={`frame grid grid-cols-[1fr_auto] items-center gap-3 p-3 cursor-pointer hover:bg-surface transition-colors ${
                  isDisassembled ? 'opacity-70' : ''
                }`}
                onClick={() => navigate(`/bouquets/${b.id}`)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                    {b.imageUrl ? (
                      <img
                        src={b.imageUrl}
                        alt={b.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-text-tertiary">
                        <Sparkles className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-body-md font-semibold text-text-primary truncate">
                        {b.name}
                      </span>
                      {isDisassembled && (
                        <span className="badge badge-cancelled badge-sm gap-1">
                          <Undo2 className="h-3 w-3" />
                          разобран
                        </span>
                      )}
                    </div>
                    <div className="text-body-sm text-text-secondary">
                      {b.items.length} поз. •{' '}
                      {new Date(b.createdAt).toLocaleDateString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <span className="text-heading-3 text-brand">
                    {b.totalCost} ₽
                  </span>
                  <span className="text-body-sm text-text-secondary">
                    товары {b.itemsTotal} + работа {b.workCost}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}