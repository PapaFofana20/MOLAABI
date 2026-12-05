import type { PaymentMethod, PaymentStatus } from "./order";

export type SalesPeriod = "days" | "weeks" | "months";

export interface SalesPoint {
  label: string;
  revenue: number;
  orders: number;
}

export interface OverviewStats {
  totalRevenue: number;
  monthRevenue: number;
  monthRevenueDelta: number;
  ordersCount: number;
  productsCount: number;
  customersCount: number;
  pendingOrders: number;
  outOfStock: number;
  lowStock: number;
  averageBasket: number;
}

export interface DistributionSlice {
  name: string;
  value: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  revenue: number;
}

export interface Transaction {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  date: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  logoUrl: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  openingHours: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  deliveryInfo: string;
  paymentMethods: Record<PaymentMethod, boolean>;
}
