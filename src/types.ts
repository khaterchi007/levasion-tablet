/** new → accepted (en préparation) → served → paid ; cancelled à tout moment avant paiement. */
export type OrderStatus = 'new' | 'accepted' | 'served' | 'paid' | 'cancelled';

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

export type Role = 'admin' | 'staff';

export type Session = {
  token: string;
  user: { email: string; name: string; picture: string | null; role?: Role };
};

export type TeamMember = {
  email: string;
  name: string;
  role: Role;
  createdAt: string;
  lastLoginAt: string | null;
  /** Administrateur principal défini par ADMIN_EMAILS côté serveur : non modifiable */
  locked: boolean;
};

/** "12,50" / "12.5" / "12" → 1250 centimes ; null si invalide */
export function parseEuros(input: string): number | null {
  const v = input.trim().replace(/\s|€/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  return Math.round(Number(v) * 100);
}

export const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;
