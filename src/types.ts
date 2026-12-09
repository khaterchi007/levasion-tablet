export type OrderStatus = 'new' | 'preparing' | 'served' | 'cancelled';

export type OrderLine = {
  itemId: string;
  name: string;
  unitPriceCents: number;
  qty: number;
  note: string;
};

export type Order = {
  id: string;
  table: number;
  status: OrderStatus;
  note: string;
  totalCents: number;
  handledBy: string | null;
  createdAt: string;
  updatedAt: string;
  lines: OrderLine[];
};

export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  available: boolean;
};

export type Category = { id: string; name: string; items: MenuItem[] };

export type Session = { token: string; user: { email: string; name: string; picture: string | null } };

export const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;
