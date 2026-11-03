const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('temerachi_token');
}

export function setSession(token: string, user: unknown) {
  localStorage.setItem('temerachi_token', token);
  localStorage.setItem('temerachi_user', JSON.stringify(user));
}

export function getUser<T = { id?: string; fullName: string; role: string; email: string; employeeId?: string | null }>() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('temerachi_user');
  return raw ? (JSON.parse(raw) as T) : null;
}

export function logout() {
  localStorage.removeItem('temerachi_token');
  localStorage.removeItem('temerachi_user');
  window.location.href = '/login';
}

export async function apiForm<T = unknown>(path: string, form: FormData, method = 'POST'): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (res.status === 401) {
    logout();
    throw new Error('Unauthorized');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(message || 'Request failed');
  }
  return data as T;
}

export async function apiBlob(path: string) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 401) {
    logout();
    throw new Error('Unauthorized');
  }
  if (!res.ok) throw new Error('File not found');
  return res.blob();
}

export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    logout();
    throw new Error('Unauthorized');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(message || 'Request failed');
  }
  return data as T;
}

export function money(value: number | string | null | undefined, currency = 'ETB') {
  const n = Number(value || 0);
  return `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function kg(value: number | string | null | undefined) {
  return `${Number(value || 0).toLocaleString()} kg`;
}
