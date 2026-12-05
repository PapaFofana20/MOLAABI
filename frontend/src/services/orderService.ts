import { seedOrders } from "@/data/orders";
import type { CheckoutInput, Order, OrderItem, OrderStatus, PaymentStatus } from "@/types/order";
import { STORAGE_KEYS } from "@/utils/constants";
import { wait } from "@/utils/helpers";
import { productService } from "./productService";
import { createPersistedStore } from "./storage";

const store = createPersistedStore<Order[]>(STORAGE_KEYS.orders, () => seedOrders);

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

export const orderService = {
  store,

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
  },

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<void> {
    await wait(250);
    store.set((prev) => prev.map((o) => (o.id === id ? { ...o, paymentStatus, updatedAt: nowIso() } : o)));
  },
};
