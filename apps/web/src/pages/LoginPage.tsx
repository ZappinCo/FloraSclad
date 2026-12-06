import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff, Flower2, Lock } from 'lucide-react';
import { LoginSchema, RegisterSchema } from '@flora/shared';
import { useAuth } from '../auth/AuthContext';
import { http } from '../api/client';

type Mode = 'login' | 'register';
type FieldErrors = Record<string, string>;

interface BootstrapStatus {
  needsBootstrap: boolean;
  registrationOpen: boolean;
  userCount: number;
}

export function LoginPage() {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/';

  const [mode, setMode] = useState<Mode>('login');
  const [bootstrap, setBootstrap] = useState<BootstrapStatus | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // 1. Загружаем статус регистрации
  useEffect(() => {
    http<BootstrapStatus>('/auth/bootstrap-status')
      .then((status) => {
        setBootstrap(status);
        if (status.needsBootstrap) setMode('register');
      })
      .catch(() =>
        setBootstrap({ needsBootstrap: false, registrationOpen: false, userCount: 0 }),
      );
  }, []);

  if (!loading && user) return <Navigate to={from} replace />;

  const registrationOpen = bootstrap?.registrationOpen ?? false;
  const needsBootstrap = bootstrap?.needsBootstrap ?? false;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const payload =
      mode === 'register' ? { name, email, password } : { email, password };
    const schema = mode === 'register' ? RegisterSchema : LoginSchema;
    const parsed = schema.safeParse(payload);

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<string, string[]>;
      const mapped: FieldErrors = {};
      for (const [key, val] of Object.entries(flat)) {
        if (val?.[0]) mapped[key] = val[0];
      }
      setFieldErrors(mapped);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(parsed.data as Parameters<typeof register>[0]);
      } else {
        await login(parsed.data);
      }
      navigate(from, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Что-то пошло не так';
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode() {
    setMode((m) => (m === 'login' ? 'register' : 'login'));
    setFieldErrors({});
    setServerError(null);
  }

  const title = needsBootstrap
    ? 'Создайте администратора'
    : mode === 'login'
      ? 'Войдите в систему'
      : 'Создайте новый аккаунт';

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6">
      {/* Логотип */}
      <div className="mb-10 flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-light">
          <Flower2 className="h-8 w-8 text-brand" strokeWidth={2} />
        </div>
        <h1 className="text-heading-1 text-brand">FloraСклад</h1>
        <p className="text-body-md text-text-secondary text-center">{title}</p>
      </div>

      {/* Подсказка при bootstrap */}
      {needsBootstrap && (
        <div className="mb-6 rounded-xl bg-brand-light px-4 py-3 text-body-md text-text-primary">
          В системе пока нет пользователей. Первый зарегистрированный аккаунт
          автоматически станет администратором.
        </div>
      )}

      {/* Форма */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {mode === 'register' && (
          <label className="field">
            <span className="field-label">Имя</span>
            <input
              className={`input ${fieldErrors.name ? 'input-error' : ''}`}
              type="text"
              autoComplete="name"
              placeholder="Как к вам обращаться"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={submitting}
            />
            {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
          </label>
        )}

        <label className="field">
          <span className="field-label">Email</span>
          <input
            className={`input ${fieldErrors.email ? 'input-error' : ''}`}
            type="email"
            autoComplete="email"
            placeholder="mail@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            autoFocus
          />
          {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
        </label>

        <label className="field">
          <span className="field-label">Пароль</span>
          <div className="relative">
            <input
              className={`input pr-10 ${fieldErrors.password ? 'input-error' : ''}`}
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'login' ? 'Ваш пароль' : 'Минимум 6 символов'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-2 text-text-tertiary transition-colors hover:text-text-primary"
              tabIndex={-1}
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
        </label>

        {serverError && (
          <div className="rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text">
            {serverError}
          </div>
        )}

        <button
          type="submit"
          className="button button-primary mt-2 w-full py-3.5"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="button-loader" />{' '}
              {mode === 'login' ? 'Вход…' : 'Создание…'}
            </>
          ) : mode === 'login' ? (
            'Войти'
          ) : (
            'Создать аккаунт'
          )}
        </button>
      </form>

      {/* Переключение — только если разрешена публичная регистрация */}
      {registrationOpen && !needsBootstrap && (
        <p className="mt-6 text-center text-body-md text-text-secondary">
          {mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
          <button
            type="button"
            onClick={switchMode}
            className="font-medium text-brand transition-opacity hover:opacity-80"
          >
            {mode === 'login' ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </p>
      )}

      {/* Замок, если регистрация закрыта */}
      {bootstrap && !registrationOpen && (
        <div className="mt-6 flex items-center justify-center gap-2 text-body-sm text-text-secondary">
          <Lock className="h-4 w-4" />
          Регистрация новых аккаунтов закрыта
        </div>
      )}
    </main>
  );
}