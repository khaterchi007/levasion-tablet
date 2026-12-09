import { API_URL } from './config';
import type { Category, MenuItem, Order, OrderStatus, Session } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, token: string | null, init?: RequestInit): Promise<T> {
  const res = await fetch(API_URL + path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Erreur ${res.status}`, res.status);
  return body as T;
}

export const api = {
  loginWithGoogle: (idToken: string) =>
    call<Session>('/api/auth/google', null, { method: 'POST', body: JSON.stringify({ idToken }) }),

  orders: (token: string) =>
    call<{ orders: Order[] }>('/api/admin/orders?status=new,preparing', token).then((r) => r.orders),

  setStatus: (token: string, id: string, status: OrderStatus) =>
    call<Order>(`/api/admin/orders/${id}`, token, { method: 'PATCH', body: JSON.stringify({ status }) }),

  menu: (token: string) => call<{ categories: Category[] }>('/api/admin/menu', token).then((r) => r.categories),

  setAvailable: (token: string, id: string, available: boolean) =>
    call<MenuItem>(`/api/admin/menu/items/${id}`, token, { method: 'PATCH', body: JSON.stringify({ available }) }),
};
