import { API_URL } from './config';
import type { Category, MenuItem, Order, OrderStatus, Role, Session, TeamMember } from './types';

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
      // Pas de Content-Type sans corps : l'API refuse un DELETE "JSON" vide
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Erreur ${res.status}`, res.status);
  return body as T;
}

export const api = {
  loginWithGoogle: (idToken: string) =>
    call<Session>('/api/auth/google', null, { method: 'POST', body: JSON.stringify({ idToken }) }),

  orders: (token: string) =>
    call<{ orders: Order[] }>('/api/admin/orders?status=new,accepted,served', token).then((r) => r.orders),

  setStatus: (token: string, id: string, status: OrderStatus) =>
    call<Order>(`/api/admin/orders/${id}`, token, { method: 'PATCH', body: JSON.stringify({ status }) }),

  menu: (token: string) => call<{ categories: Category[] }>('/api/admin/menu', token).then((r) => r.categories),

  setAvailable: (token: string, id: string, available: boolean) =>
    call<MenuItem>(`/api/admin/menu/items/${id}`, token, { method: 'PATCH', body: JSON.stringify({ available }) }),

  me: (token: string) => call<{ email: string; name: string; role: Role }>('/api/admin/me', token),

  // ---- Back-office (rôle admin)
  createCategory: (token: string, name: string) =>
    call<Category>('/api/admin/menu/categories', token, { method: 'POST', body: JSON.stringify({ name }) }),
  renameCategory: (token: string, id: string, name: string) =>
    call<Category>(`/api/admin/menu/categories/${id}`, token, { method: 'PATCH', body: JSON.stringify({ name }) }),
  deleteCategory: (token: string, id: string) =>
    call<void>(`/api/admin/menu/categories/${id}`, token, { method: 'DELETE' }),

  createItem: (token: string, item: { categoryId: string; name: string; description: string; priceCents: number }) =>
    call<MenuItem>('/api/admin/menu/items', token, { method: 'POST', body: JSON.stringify(item) }),
  updateItem: (token: string, id: string, patch: { name?: string; description?: string; priceCents?: number }) =>
    call<MenuItem>(`/api/admin/menu/items/${id}`, token, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteItem: (token: string, id: string) => call<void>(`/api/admin/menu/items/${id}`, token, { method: 'DELETE' }),

  users: (token: string) => call<{ users: TeamMember[] }>('/api/admin/users', token).then((r) => r.users),
  addUser: (token: string, email: string, role: Role) =>
    call<TeamMember>('/api/admin/users', token, { method: 'POST', body: JSON.stringify({ email, role }) }),
  setRole: (token: string, email: string, role: Role) =>
    call<TeamMember>(`/api/admin/users/${encodeURIComponent(email)}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  deleteUser: (token: string, email: string) =>
    call<void>(`/api/admin/users/${encodeURIComponent(email)}`, token, { method: 'DELETE' }),
};
