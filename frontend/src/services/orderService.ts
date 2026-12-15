import type { CheckoutInput, Order, OrderItem, OrderStatus, PaymentStatus } from "@/types/order";
import { STORAGE_KEYS } from "@/utils/constants";
import { ApiError, apiJson, apiJsonAll } from "./api";
import { orderLoad } from "./loadingState";
import { createPersistedStore, registerSensitiveClear } from "./storage";

// Les commandes contiennent des données personnelles : stockage de SESSION
// (effacé à la fermeture de l'onglet) et non localStorage (persistant).
// Migration douce : les anciennes données locales sont transférées une fois
// vers la session courante, puis supprimées du stockage persistant.
try {
  const legacy = window.localStorage.getItem(STORAGE_KEYS.orders);
  if (legacy && !window.sessionStorage.getItem(STORAGE_KEYS.orders)) {
    window.sessionStorage.setItem(STORAGE_KEYS.orders, legacy);
  }
  window.localStorage.removeItem(STORAGE_KEYS.orders);
} catch {
  /* stockage indisponible */
}

const store = createPersistedStore<Order[]>(STORAGE_KEYS.orders, () => [], undefined, "session");

const ORDER_STATUSES: OrderStatus[] = ["new", "pending", "confirmed", "preparing", "shipping", "delivered", "cancelled"];

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ["pending", "confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["shipping", "cancelled"],
  shipping: ["delivered"],
  delivered: [],
  cancelled: ["new"],
};

/** Transitions autorisées depuis un statut (table vide pour un statut inconnu). */
export function allowedTransitions(status: OrderStatus): OrderStatus[] {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

// Les commandes contiennent des données personnelles : nettoyage à la déconnexion.
registerSensitiveClear(() => store.reset());
registerSensitiveClear(() => orderLoad.reset());

const stringOr = (value: unknown, fallback = ""): string => (typeof value === "string" ? value : fallback);
const numberOr = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const statusOr = (value: unknown, fallback: OrderStatus = "new"): OrderStatus =>
  ORDER_STATUSES.includes(value as OrderStatus) ? (value as OrderStatus) : fallback;
const nonNegative = (value: unknown, fallback = 0): number => Math.max(0, numberOr(value, fallback));
const positiveInteger = (value: unknown, fallback = 1): number => {
  const n = Math.floor(numberOr(value, fallback));
  return Number.isFinite(n) && n >= 1 ? n : fallback;
};

export function normalizeOrder(raw: unknown): Order | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = stringOr(row.id);
  if (!id) return null;
  const customer = (row.customer && typeof row.customer === "object" ? row.customer : {}) as Record<string, unknown>;
  const delivery = (row.delivery && typeof row.delivery === "object" ? row.delivery : {}) as Record<string, unknown>;
  const status = statusOr(row.status);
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
            unitPrice: nonNegative(item.unitPrice),
            quantity: positiveInteger(item.quantity),
          };
        })
        .filter((it): it is OrderItem => it !== null)
    : [];
  const createdAt = stringOr(row.createdAt, new Date().toISOString());
  const history = Array.isArray(row.history) && row.history.length
    ? row.history
        .filter((h): h is Record<string, unknown> => !!h && typeof h === "object")
        .map((h) => ({ status: statusOr(h.status, status), at: stringOr(h.at, createdAt) }))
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
    subtotal: nonNegative(row.subtotal),
    shippingFee: nonNegative(row.shippingFee),
    total: nonNegative(row.total),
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
      // Toutes les pages : le backend plafonne `limit` à 200 et le tableau de
      // bord calculait son chiffre d'affaires sur ce seul lot.
      const data = await apiJsonAll<unknown>("/api/orders");
      if (Array.isArray(data)) {
        const normalized = data.map(normalizeOrder).filter((o): o is Order => o !== null);
        store.set(normalized);
      }
      orderLoad.set({ loading: false, loaded: true, error: null });
    } catch (error) {
      // Échec de charge : on laisse loaded à false pour permettre une nouvelle tentative.
      orderLoad.set({
        loading: false,
        loaded: false,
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
  allowedTransitions,

  /** Crée la commande. Le serveur recalcule prix, livraison et statut de paiement. */
  async create(input: CheckoutInput, items: OrderItem[], idempotencyKey?: string): Promise<Order> {
    const created = await apiJson<unknown>("/api/orders", {
      method: "POST",
      // Une même clé rejouée renvoie la commande déjà créée au lieu d'en créer
      // une seconde et de décrémenter le stock deux fois.
      idempotencyKey,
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
        // Champ piège : transmis tel quel, vide pour un humain.
        website: input.website || undefined,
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
    if (!allowedTransitions(order.status).includes(status)) {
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

  /**
   * Suppression définitive d'une commande (administration).
   * Le backend restitue le stock des articles non annulés/non livrés ; on ne
   * retire la commande du store qu'après une réponse 204 réussie.
   */
  async remove(id: string): Promise<void> {
    await apiJson<void>(`/api/orders/${encodeURIComponent(id)}`, { method: "DELETE" });
    store.set((prev) => prev.filter((o) => o.id !== id));
  },
};
