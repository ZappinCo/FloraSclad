import { ArrowLeft, Flower2, Home } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';

export function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const canGoBack = window.history.length > 1;
  const homePath = user ? '/' : '/login';

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 p-6 text-center">
      {/* Иконка + код */}
      <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-brand-light">
        <Flower2 className="h-12 w-12 text-brand" strokeWidth={1.8} />
        <span className="absolute -bottom-2 -right-2 rounded-full bg-brand px-2.5 py-1 text-body-sm font-semibold text-white shadow-sm">
          404
        </span>
      </div>

      {/* Заголовок */}
      <div className="flex flex-col gap-2">
        <h1 className="text-heading-1 text-text-primary">Страница не найдена</h1>
        <p className="text-body-md text-text-secondary">
          Возможно, ссылка устарела или страница была удалена.
        </p>
      </div>

      {/* Путь, по которому пришли */}
      <code className="max-w-full truncate rounded-lg bg-surface px-3 py-1.5 text-body-sm text-text-secondary">
        {location.pathname}
      </code>

      {/* Кнопки */}
      <div className="flex w-full flex-col gap-3 pt-2">
        <button
          onClick={() => navigate(homePath, { replace: true })}
          className="button button-primary w-full py-3.5"
        >
          <Home className="h-5 w-5" />
          {user ? 'На главную' : 'Ко входу'}
        </button>

        {canGoBack && (
          <button
            onClick={() => navigate(-1)}
            className="button button-tertiary w-full py-3.5"
          >
            <ArrowLeft className="h-5 w-5" />
            Назад
          </button>
        )}
      </div>
    </main>
  );
}