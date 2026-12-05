import { seedOrders } from "@/data/orders";
import type { CheckoutInput, Order, OrderItem, OrderStatus, PaymentStatus } from "@/types/order";
import { STORAGE_KEYS } from "@/utils/constants";
import { wait } from "@/utils/helpers";
import { productService } from "./productService";
import { createPersistedStore } from "./storage";
import { authService } from "./authService";

const store = createPersistedStore<Order[]>(STORAGE_KEYS.orders, () => seedOrders);

const API_BASE = import.meta.env.VITE_API_URL || "";

function authHeaders(): Record<string, string> {
  const session = authService.store.get();
  const token = session?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const nowIso = () => new Date().toISOString();

function nextNumber(): string {
  const year = new Date().getFullYear();
  const max = store
    .get()
    .map((o) => Number(o.number.split("-").pop()))
    .filter((n) => !Number.isNaN(n))
    .reduce((a, b) => Math.max(a, b), 1000);
  return `MOL-${year}-${max + 1}`;
}

export const orderSelectors = {
  byId: (orders: Order[], id: string) => orders.find((o) => o.id === id),
  byNumber: (orders: Order[], number: string) => orders.find((o) => o.number === number),
};

/** Charge les commandes depuis l'API backend (Supabase) et les met dans le store local.
 * Vide d'abord le stockage local pour que l'API soit la source de vérité unique.
 */
export async function loadOrders(): Promise<void> {
  store.set(() => []);

  try {
    const res = await fetch(`${API_BASE}/api/orders`, { headers: authHeaders() });
    if (!res.ok) return;
    const orders = await res.json();
    if (Array.isArray(orders)) store.set(() => orders);
  } catch {
    // API indisponible : le store reste vide jusqu'à prochaine tentative
  }
}

export const orderService = {
  store,
  loadOrders,

  /** Crée une commande (paiement simulé — aucune transaction réelle). */
  async create(input: CheckoutInput, items: OrderItem[], shippingFee: number): Promise<Order> {
    await wait(1100);
    const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
    const at = nowIso();
    const order: Order = {
      id: `ord_${Date.now().toString(36)}`,
      number: nextNumber(),
      customer: input.customer,
      delivery: input.delivery,
      items,
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "cash_on_delivery" ? "pending" : "paid",
      status: "new",
      history: [{ status: "new", at }],
      createdAt: at,
      updatedAt: at,
    };
    items.forEach((it) => productService.applyStockDelta(it.productId, -it.quantity));
    store.set((prev) => [order, ...prev]);

    // Synchronise avec l'API backend (Supabase)
    try {
      await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          customer: {
            firstName: input.customer.firstName,
            lastName: input.customer.lastName,
            phone: input.customer.phone,
            email: input.customer.email || undefined,
          },
          delivery: {
            region: input.delivery.region,
            city: input.delivery.city,
            address: input.delivery.address,
            instructions: input.delivery.instructions || undefined,
          },
          paymentMethod: input.paymentMethod,
          items: items.map((it) => ({
            productId: it.productId,
            name: it.name,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            image: it.image || undefined,
          })),
        }),
      });
    } catch {
      // API indisponible : on garde le store local uniquement
    }

    return order;
  },

  async updateStatus(id: string, status: OrderStatus): Promise<void> {
    await wait(300);
    const order = store.get().find((o) => o.id === id);
    if (!order || order.status === status) return;
    // Cohérence des stocks lors d'une annulation / réactivation
    const wasCancelled = order.status === "cancelled";
    const isCancelled = status === "cancelled";
    if (!wasCancelled && isCancelled) {
      order.items.forEach((it) => productService.applyStockDelta(it.productId, it.quantity));
    } else if (wasCancelled && !isCancelled) {
      order.items.forEach((it) => productService.applyStockDelta(it.productId, -it.quantity));
    }
    const at = nowIso();
    const paymentStatus: PaymentStatus =
      status === "delivered" && order.paymentStatus === "pending"
        ? "paid"
        : status === "cancelled" && order.paymentStatus === "paid"
          ? "refunded"
          : order.paymentStatus;
    store.set((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, status, paymentStatus, history: [...o.history, { status, at }], updatedAt: at } : o,
      ),
    );

    // Synchronise avec l'API backend (Supabase)
    try {
      await fetch(`${API_BASE}/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ status }),
      });
    } catch {
      // API indisponible
    }
  },

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<void> {
    await wait(250);
    store.set((prev) => prev.map((o) => (o.id === id ? { ...o, paymentStatus, updatedAt: nowIso() } : o)));

    try {
      await fetch(`${API_BASE}/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ paymentStatus }),
      });
    } catch {
      // API indisponible
    }
  },
};
