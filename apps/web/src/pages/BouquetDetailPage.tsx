import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Sparkles, Trash2, Undo2 } from 'lucide-react';
import {
  fetchBouquet,
  deleteBouquet,
  disassembleBouquet,
} from '../api/bouquets';
import { BackButton } from '../components/BackButton';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../auth/AuthContext';

export function BouquetDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const bouquetId = Number(id);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmDisassemble, setConfirmDisassemble] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: bouquet, isLoading, isError } = useQuery({
    queryKey: ['bouquet', bouquetId],
    queryFn: () => fetchBouquet(bouquetId),
    enabled: Number.isFinite(bouquetId) && bouquetId > 0,
  });

  const disassembleMutation = useMutation({
    mutationFn: () => disassembleBouquet(bouquetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.invalidateQueries({ queryKey: ['bouquet', bouquetId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      setConfirmDisassemble(false);
      setActionError(null);
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteBouquet(bouquetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.removeQueries({ queryKey: ['bouquet', bouquetId] });
      navigate('/bouquets', { replace: true });
    },
    onError: (err: Error) => setActionError(err.message),
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-body-md text-text-secondary">
        Загрузка…
      </div>
    );
  }

  if (isError || !bouquet) {
    return (
      <div className="p-6 flex flex-col items-center gap-4">
        <AlertTriangle className="h-10 w-10 text-danger" />
        <p className="text-body-md text-text-primary">Букет не найден</p>
        <button
          className="button button-primary"
          onClick={() => navigate('/bouquets')}
        >
          К букетам
        </button>
      </div>
    );
  }

  const isDisassembled = bouquet.disassembledAt !== null;
  const canDelete = user?.role === 'admin';

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton />
          <h1 className="text-heading-1 text-brand truncate">
            {bouquet.name}
          </h1>
        </div>
        {canDelete && isDisassembled && (
          <button
            onClick={() => {
              setActionError(null);
              setConfirmDelete(true);
            }}
            className="p-2 text-text-secondary hover:bg-cancelled-bg hover:text-cancelled-text rounded-full transition-colors"
            aria-label="Удалить букет"
            title="Удалить букет"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        )}
      </header>

      {/* Фото */}
      {bouquet.imageUrl && (
        <div className="mb-4 overflow-hidden rounded-2xl bg-surface aspect-video">
          <img
            src={bouquet.imageUrl}
            alt={bouquet.name}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Статус + дата */}
      <div className="mb-4 flex flex-wrap items-center gap-2 text-body-sm text-text-secondary">
        <span>
          Собран{' '}
          {new Date(bouquet.createdAt).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
        {isDisassembled && (
          <span className="badge badge-cancelled gap-1">
            <Undo2 className="h-3 w-3" />
            Разобран{' '}
            {new Date(bouquet.disassembledAt!).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'short',
            })}
          </span>
        )}
      </div>

      {/* Состав */}
      <h2 className="text-heading-3 mb-2">Состав</h2>
      <div className="flex flex-col gap-2 mb-5">
        {bouquet.items.map((i) => (
          <div
            key={i.id}
            className="frame flex items-center justify-between p-3"
          >
            <div className="flex flex-col">
              <span className="text-body-md text-text-primary font-medium">
                {i.productName}
              </span>
              <span className="text-body-sm text-text-secondary">
                {i.quantity} × {i.pricePerUnit} ₽
              </span>
            </div>
            <span className="text-body-md font-semibold text-text-primary">
              {i.lineTotal} ₽
            </span>
          </div>
        ))}
      </div>

      {/* Итого */}
      <div className="frame flex flex-col gap-2 p-4 mb-5">
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary">Стоимость товаров</span>
          <span className="text-text-primary">{bouquet.itemsTotal} ₽</span>
        </div>
        <div className="flex justify-between text-body-md">
          <span className="text-text-secondary flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" />
            Работа флориста
          </span>
          <span className="text-text-primary">{bouquet.workCost} ₽</span>
        </div>
        <hr className="border-border/60" />
        <div className="flex justify-between text-heading-2">
          <span className="text-text-primary">Итого</span>
          <span className="text-brand">{bouquet.totalCost} ₽</span>
        </div>
      </div>

      {/* Действия */}
      {!isDisassembled && (
        <button
          onClick={() => {
            setActionError(null);
            setConfirmDisassemble(true);
          }}
          className="button button-tertiary w-full py-3.5 rounded-xl"
          disabled={disassembleMutation.isPending}
        >
          <Undo2 className="h-5 w-5" />
          Разобрать букет (вернуть товары на склад)
        </button>
      )}

      {actionError && (
        <div className="mt-3 rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text">
          {actionError}
        </div>
      )}

      {/* Подтверждение разбора */}
      {confirmDisassemble && (
        <ConfirmDialog
          title="Разобрать букет?"
          description={
            <>
              Все товары из букета <strong>{bouquet.name}</strong> вернутся на
              склад в те же партии, откуда были списаны. Букет останется в
              истории как «разобран».
            </>
          }
          confirmLabel="Разобрать"
          variant="primary"
          busy={disassembleMutation.isPending}
          error={actionError}
          onConfirm={() => disassembleMutation.mutate()}
          onClose={() => {
            setConfirmDisassemble(false);
            setActionError(null);
          }}
        />
      )}

      {/* Подтверждение удаления */}
      {confirmDelete && (
        <ConfirmDialog
          title="Удалить букет?"
          description={
            <>
              Запись о букете <strong>{bouquet.name}</strong> будет удалена
              из истории. Товары уже возвращены на склад при разборе.
            </>
          }
          confirmLabel="Удалить"
          variant="danger"
          busy={deleteMutation.isPending}
          error={actionError}
          onConfirm={() => deleteMutation.mutate()}
          onClose={() => {
            setConfirmDelete(false);
            setActionError(null);
          }}
        />
      )}
    </div>
  );
}