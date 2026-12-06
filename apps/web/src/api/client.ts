const BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'flora.token';

interface HttpOptions extends RequestInit {
  token?: string | null;
}


export async function http<T>(path: string, init?: HttpOptions): Promise<T> {
  const { token: explicitToken, headers, ...rest } = init ?? {};

  const token =
    explicitToken ??
    (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null);

  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    let body: unknown = null;
    try {
      body = await res.json();
      if (body && typeof body === 'object' && 'message' in body) {
        const raw = (body as { message: unknown }).message;
        message = Array.isArray(raw) ? String(raw[0]) : String(raw);
      }
    } catch {
      /* not JSON */
    }
    const err = new Error(message) as Error & { status: number; body: unknown };
    err.status = res.status;
    err.body = body;
    throw err;
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}