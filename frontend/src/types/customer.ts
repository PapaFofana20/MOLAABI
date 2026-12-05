/** Coordonnées saisies lors d'une commande (aucun compte client). */
export interface CustomerContact {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  region: string;
  city: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city: string;
  region: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string;
}
