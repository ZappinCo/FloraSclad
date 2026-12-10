import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  KeyRound,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  Users as UsersIcon,
  X,
} from 'lucide-react';
import { USER_ROLE_LABELS, type UserPublic, type UserRole } from '@flora/shared';
import { BackButton } from '../components/BackButton';
import { SearchInput } from '../components/SearchInput';
import { useAuth } from '../auth/AuthContext';
import { useUsers } from '../hooks/useUsers';
import {
  changeUserPassword,
  createUser,
  deleteUser,
  updateUser,
} from '../api/users';

export function UsersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: me } = useAuth();
  const { data: users = [], isLoading } = useUsers();

  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<UserPublic | 'new' | null>(null);
  const [changingPassword, setChangingPassword] = useState<UserPublic | null>(
    null,
  );
  const [deleting, setDeleting] = useState<UserPublic | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      users.filter(
        (u) =>
          u.name.toLowerCase().includes(query.toLowerCase()) ||
          u.email.toLowerCase().includes(query.toLowerCase()),
      ),
    [users, query],
  );

  if (me?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleting(null);
      setActionError(null);
    },
    onError: (err: Error) => setActionError(err.message),
  });

  function handleSaved() {
    queryClient.invalidateQueries({ queryKey: ['users'] });
    setEditing(null);
    setChangingPassword(null);
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BackButton />
          <div>
            <h1 className="text-heading-1 text-text-primary">Пользователи</h1>
            <p className="text-body-sm text-text-secondary mt-1">
              Управление доступом и ролями
            </p>
          </div>
        </div>
        <button
          className="button button-primary"
          onClick={() => setEditing('new')}
        >
          <Plus className="h-4 w-4" />
          Добавить
        </button>
      </header>

      <div className="mb-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Имя или email"
        />
      </div>

      {actionError && (
        <div className="mb-4 rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <div className="py-8 text-center text-body-md text-text-secondary">
          Загрузка…
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-8 text-center text-body-md text-text-secondary">
          Пользователей нет
        </div>
      ) : (
        <div className="frame flex flex-col">
          {filtered.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              isMe={u.id === me?.id}
              onEdit={() => setEditing(u)}
              onPassword={() => setChangingPassword(u)}
              onDelete={() => setDeleting(u)}
            />
          ))}
        </div>
      )}

      {editing && (
        <UserFormModal
          mode={editing === 'new' ? 'create' : 'edit'}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      {changingPassword && (
        <ChangePasswordModal
          user={changingPassword}
          onClose={() => setChangingPassword(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <DeleteConfirmModal
          user={deleting}
          busy={deleteMutation.isPending}
          onClose={() => {
            setDeleting(null);
            setActionError(null);
          }}
          onConfirm={() => deleteMutation.mutate(deleting.id)}
        />
      )}
    </div>
  );
}

// ============================================================
// Строка
// ============================================================

function UserRow({
  user,
  isMe,
  onEdit,
  onPassword,
  onDelete,
}: {
  user: UserPublic;
  isMe: boolean;
  onEdit: () => void;
  onPassword: () => void;
  onDelete: () => void;
}) {
  const initials = user.name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-3 py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand text-body-md font-semibold">
          {initials || <UsersIcon className="h-5 w-5" />}
        </div>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-body-md font-semibold text-text-primary truncate">
              {user.name}
            </span>
            {isMe && (
              <span className="badge badge-neutral badge-sm">вы</span>
            )}
          </div>
          <span className="text-body-sm text-text-secondary truncate">
            {user.email}
          </span>
        </div>
        <span
          className={`badge badge-lg ${
            user.role === 'admin' ? 'badge-approved' : 'badge-neutral'
          }`}
        >
          {user.role === 'admin' && <Shield className="h-3 w-3" />}
          {USER_ROLE_LABELS[user.role]}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          className="rounded-lg p-2 text-text-secondary hover:bg-surface hover:text-text-primary transition-colors"
          onClick={onEdit}
          title="Редактировать"
          aria-label="Редактировать"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          className="rounded-lg p-2 text-text-secondary hover:bg-surface hover:text-text-primary transition-colors"
          onClick={onPassword}
          title="Сменить пароль"
          aria-label="Сменить пароль"
        >
          <KeyRound className="h-4 w-4" />
        </button>
        <button
          className="rounded-lg p-2 text-text-tertiary hover:bg-cancelled-bg hover:text-cancelled-text transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          onClick={onDelete}
          disabled={isMe}
          title={isMe ? 'Нельзя удалить себя' : 'Удалить'}
          aria-label="Удалить"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ============================================================
// Модалка создания/редактирования
// ============================================================

function UserFormModal({
  mode,
  initial,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  initial?: UserPublic;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user: me } = useAuth();
  const [name, setName] = useState(initial?.name ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(initial?.role ?? 'florist');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSelf = initial?.id === me?.id;

  const mutation = useMutation({
    mutationFn: async () => {
      if (mode === 'create') {
        return createUser({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        });
      }
      return updateUser(initial!.id, {
        name: name.trim(),
        role,
      });
    },
    onSuccess: onSaved,
    onError: (err: Error) => setError(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Введите имя');
    if (mode === 'create' && !email.trim()) return setError('Введите email');
    if (mode === 'create' && password.length < 6)
      return setError('Пароль минимум 6 символов');
    mutation.mutate();
  }

  return (
    <Modal onClose={onClose} title={mode === 'create' ? 'Новый пользователь' : 'Редактирование'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="field">
          <span className="field-label">Имя</span>
          <input
            className="input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span className="field-label">Email</span>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={mode === 'edit' || submitting}
            placeholder="mail@example.com"
          />
          {mode === 'edit' && (
            <small className="field-hint">Email изменить нельзя</small>
          )}
        </label>

        {mode === 'create' && (
          <label className="field">
            <span className="field-label">Пароль</span>
            <input
              className="input"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              placeholder="Минимум 6 символов"
            />
            <small className="field-hint">
              Пароль можно передать пользователю
            </small>
          </label>
        )}

        <label className="field">
          <span className="field-label">Роль</span>
          <select
            className="input input-select"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            disabled={submitting || isSelf}
          >
            <option value="florist">{USER_ROLE_LABELS.florist}</option>
            <option value="admin">{USER_ROLE_LABELS.admin}</option>
          </select>
          {isSelf && (
            <small className="field-hint">
              Нельзя понизить собственную роль
            </small>
          )}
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
            disabled={submitting}
          >
            Отмена
          </button>
          <button
            type="submit"
            className="button button-primary"
            disabled={submitting}
          >
            {submitting ? (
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
    </Modal>
  );
}

// ============================================================
// Модалка смены пароля
// ============================================================

function ChangePasswordModal({
  user,
  onClose,
  onSaved,
}: {
  user: UserPublic;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Пароль минимум 6 символов');
      return;
    }
    setSubmitting(true);
    try {
      await changeUserPassword(user.id, { password });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal onClose={onClose} title={`Сменить пароль: ${user.name}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="field">
          <span className="field-label">Новый пароль</span>
          <div className="relative">
            <input
              className="input pr-10"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              placeholder="Минимум 6 символов"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-2 text-text-tertiary hover:text-text-primary"
              tabIndex={-1}
            >
              {showPassword ? '🙈' : '👁'}
            </button>
          </div>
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
            disabled={submitting}
          >
            Отмена
          </button>
          <button
            type="submit"
            className="button button-primary"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="button-loader" /> Смена…
              </>
            ) : (
              'Сменить пароль'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================
// Модалка удаления
// ============================================================

function DeleteConfirmModal({
  user,
  busy,
  onClose,
  onConfirm,
}: {
  user: UserPublic;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal onClose={onClose} title="Удалить пользователя?">
      <p className="text-body-md text-text-primary">
        Пользователь <strong>{user.name}</strong> ({user.email}) будет удалён.
        Это действие нельзя отменить.
      </p>
      <div className="flex justify-end gap-2 pt-4">
        <button
          type="button"
          className="button button-tertiary"
          onClick={onClose}
          disabled={busy}
        >
          Отмена
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? (
            <>
              <span className="button-loader" /> Удаление…
            </>
          ) : (
            'Удалить'
          )}
        </button>
      </div>
    </Modal>
  );
}

// ============================================================
// Универсальная модалка
// ============================================================

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-heading-2 text-text-primary">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-text-secondary hover:bg-surface hover:text-text-primary transition-colors"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}