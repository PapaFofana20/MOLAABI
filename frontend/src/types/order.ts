export type OrderStatus =
  | "new"
  | "pending"
  | "confirmed"
  | "preparing"
  | "shipping"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "wave" | "orange_money" | "cash_on_delivery";
export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface OrderItem {
  productId: string;
  categoryId: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderCustomer {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
}

export interface DeliveryAddress {
  region: string;
  city: string;
  address: string;
  instructions?: string;
}

export interface OrderHistoryEntry {
  status: OrderStatus;
  at: string;
}

export interface Order {
  id: string;
  number: string;
  customer: OrderCustomer;
  delivery: DeliveryAddress;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  history: OrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutInput {
  customer: OrderCustomer;
  delivery: DeliveryAddress;
  paymentMethod: PaymentMethod;
  /** Champ piège anti-robot : doit rester vide pour un humain. */
  website?: string;
}
