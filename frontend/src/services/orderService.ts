import type { CheckoutInput, Order, OrderItem, OrderStatus, PaymentStatus } from "@/types/order";
import { STORAGE_KEYS } from "@/utils/constants";
import { ApiError, apiJson } from "./api";
import { orderLoad } from "./loadingState";
import { createPersistedStore } from "./storage";

const store = createPersistedStore<Order[]>(STORAGE_KEYS.orders, () => []);

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ["pending", "confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["shipping", "cancelled"],
  shipping: ["delivered"],
  delivered: [],
  cancelled: ["new"],
};

const stringOr = (value: unknown, fallback = ""): string => (typeof value === "string" ? value : fallback);
const numberOr = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export function normalizeOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = stringOr(row.id);
  if (!id) return null;
  const customer = (row.customer && typeof row.customer === "object" ? row.customer : {}) as Record<string, unknown>;
  const delivery = (row.delivery && typeof row.delivery === "object" ? row.delivery : {}) as Record<string, unknown>;
  const status = stringOr(row.status, "new") as OrderStatus;
  const items: OrderItem[] = Array.isArray(row.items)
    ? row.items
        .map((it): OrderItem | null => {
          if (!it || typeof it !== "object") return null;
          const item = it as Record<string, unknown>;
          return {
            productId: stringOr(item.productId),
            categoryId: stringOr(item.categoryId),
            name: stringOr(item.name, "Article"),
            image: stringOr(item.image),
            unitPrice: numberOr(item.unitPrice),
            quantity: numberOr(item.quantity, 1),
          };
        })
        .filter((it): it is OrderItem => it !== null)
    : [];
  const createdAt = stringOr(row.createdAt, new Date().toISOString());
  const history = Array.isArray(row.history) && row.history.length
    ? row.history
        .filter((h): h is Record<string, unknown> => !!h && typeof h === "object")
        .map((h) => ({ status: stringOr(h.status, status) as OrderStatus, at: stringOr(h.at, createdAt) }))
    : [{ status, at: createdAt }];

  return {
    id,
    number: stringOr(row.number, id),
    customer: {
      firstName: stringOr(customer.firstName, "Client"),
      lastName: stringOr(customer.lastName),
      phone: stringOr(customer.phone),
      email: customer.email == null ? undefined : stringOr(customer.email),
    },
    delivery: {
      region: stringOr(delivery.region),
      city: stringOr(delivery.city),
      address: stringOr(delivery.address),
      instructions: delivery.instructions == null ? undefined : stringOr(delivery.instructions),
    },
    items,
    subtotal: numberOr(row.subtotal),
    shippingFee: numberOr(row.shippingFee),
    total: numberOr(row.total),
    paymentMethod: (["wave", "orange_money", "cash_on_delivery"].includes(stringOr(row.paymentMethod))
      ? row.paymentMethod
      : "cash_on_delivery") as Order["paymentMethod"],
    paymentStatus: (["paid", "pending", "failed", "refunded"].includes(stringOr(row.paymentStatus))
      ? row.paymentStatus
      : "pending") as PaymentStatus,
    status,
    history,
    createdAt,
    updatedAt: stringOr(row.updatedAt, createdAt),
  };
}

export const orderSelectors = {
  byId: (orders: Order[], id: string) => orders.find((o) => o.id === id),
  byNumber: (orders: Order[], number: string) => orders.find((o) => o.number === number),
};

let loadPromise: Promise<void> | null = null;

/** Charge les commandes côté administration. Ne vide jamais le store local. */
export function loadOrders(force = false): Promise<void> {
  if (!force && orderLoad.get().loaded) return Promise.resolve();
  if (!force && loadPromise) return loadPromise;

  orderLoad.set({ loading: true, loaded: false, error: null });
  loadPromise = (async () => {
    try {
      const data = await apiJson<unknown[]>("/api/orders");
      if (Array.isArray(data)) {
        const normalized = data.map(normalizeOrder).filter((o): o is Order => o !== null);
        store.set(normalized);
      }
      orderLoad.set({ loading: false, loaded: true, error: null });
    } catch (error) {
      // Visiteur public : aucune commande à charger, comportement attendu.
      orderLoad.set({
        loading: false,
        loaded: true,
        error: error instanceof Error ? error.message : "Impossible de charger les commandes",
      });
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

export const reloadOrders = () => loadOrders(true);

export const orderService = {
  store,
  loadOrders,
  reloadOrders,

  /** Crée la commande. Le serveur recalcule prix, livraison et statut de paiement. */
  async create(input: CheckoutInput, items: OrderItem[], _shippingFee: number): Promise<Order> {
    const created = await apiJson<unknown>("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customer: {
          firstName: input.customer.firstName,
          lastName: input.customer.lastName,
          phone: input.customer.phone,
          email: input.customer.email || null,
        },
        delivery: {
          region: input.delivery.region,
          city: input.delivery.city,
          address: input.delivery.address,
          instructions: input.delivery.instructions || null,
        },
        paymentMethod: input.paymentMethod,
        items: items.map((it) => ({ productId: it.productId, quantity: it.quantity })),
      }),
    });
    const order = normalizeOrder(created);
    if (!order) throw new ApiError("Réponse commande invalide", 500);
    store.set((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
    return order;
  },

  async updateStatus(id: string, status: OrderStatus): Promise<void> {
    const order = store.get().find((o) => o.id === id);
    if (!order || order.status === status) return;
    if (!ALLOWED_TRANSITIONS[order.status]?.includes(status)) {
      throw new ApiError("Transition de statut non autorisée", 400);
    }
    const updated = await apiJson<unknown>(`/api/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    const normalized = normalizeOrder(updated);
    if (normalized) store.set((prev) => prev.map((o) => (o.id === id ? normalized : o)));
  },

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<void> {
    const updated = await apiJson<unknown>(`/api/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ paymentStatus }),
    });
    const normalized = normalizeOrder(updated);
    if (normalized) store.set((prev) => prev.map((o) => (o.id === id ? normalized : o)));
  },
};
