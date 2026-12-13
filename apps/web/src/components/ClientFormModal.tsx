import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import type { Client, CreateClientDto, UpdateClientDto } from '@flora/shared';
import { createClient, updateClient } from '../api/clients';

interface Props {
  mode: 'create' | 'edit';
  initial?: Client;
  onClose: () => void;
  onSaved: (client: Client) => void;
}

export function ClientFormModal({ mode, initial, onClose, onSaved }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      const dto: CreateClientDto | UpdateClientDto = {
        name: name.trim(),
        phone: phone.trim() || null,
        address: address.trim() || null,
        comment: comment.trim() || null,
      };
      return mode === 'create'
        ? createClient(dto)
        : updateClient(initial!.id, dto);
    },
    onSuccess: (client) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client', client.id] });
      onSaved(client);
    },
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Введите имя');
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
          <h2 className="text-heading-2 text-text-primary">
            {mode === 'create' ? 'Новый клиент' : 'Редактирование'}
          </h2>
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
            <span className="field-label">Имя</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Как обращаться"
              disabled={mutation.isPending}
              autoFocus
            />
          </label>

          <label className="field">
            <span className="field-label">Телефон</span>
            <input
              className="input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+7 (900) 000-00-00"
              disabled={mutation.isPending}
            />
          </label>

          <label className="field">
            <span className="field-label">Адрес доставки</span>
            <input
              className="input"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Улица, дом, квартира"
              disabled={mutation.isPending}
            />
          </label>

          <label className="field">
            <span className="field-label">Комментарий</span>
            <textarea
              className="input input-textarea"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Предпочтения, особенности — необязательно"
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
                  <span className="button-loader" /> Сохранение…
                </>
              ) : mode === 'create' ? (
                'Создать'
              ) : (
                'Сохранить'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}