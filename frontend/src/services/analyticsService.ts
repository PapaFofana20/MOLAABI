import type { DistributionSlice, OverviewStats, SalesPeriod, SalesPoint, TopProduct, Transaction } from "@/types/dashboard";
import type { Order } from "@/types/order";
import type { Category, Product } from "@/types/product";
import { LOW_STOCK_THRESHOLD, ORDER_STATUS_LABELS } from "@/utils/constants";
import { digits } from "@/utils/helpers";
import { isPendingOrder } from "@/utils/orderStatus";

const counted = (orders: Order[]) => orders.filter((o) => o.status !== "cancelled");
const DAY = 86_400_000;
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Toutes les statistiques sont calculées à partir des commandes et produits (aucune valeur figée). */
export const analyticsService = {
  overview(orders: Order[], products: Product[]): OverviewStats {
    const valid = counted(orders);
    const totalRevenue = valid.reduce((s, o) => s + o.total, 0);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    const inRange = (o: Order, a: number, b: number) => {
      const t = new Date(o.createdAt).getTime();
      return t >= a && t < b;
    };
    const monthRevenue = valid.filter((o) => inRange(o, monthStart, Infinity)).reduce((s, o) => s + o.total, 0);
    const prevRevenue = valid.filter((o) => inRange(o, prevStart, monthStart)).reduce((s, o) => s + o.total, 0);
    const active = products.filter((p) => p.status !== "archived");
    return {
      totalRevenue,
      monthRevenue,
      monthRevenueDelta: prevRevenue ? Math.round(((monthRevenue - prevRevenue) / prevRevenue) * 100) : 0,
      ordersCount: orders.length,
      productsCount: products.length,
      customersCount: new Set(orders.map((o) => digits(o.customer.phone))).size,
      pendingOrders: orders.filter((o) => isPendingOrder(o.status)).length,
      outOfStock: active.filter((p) => p.stock === 0).length,
      lowStock: active.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD).length,
      averageBasket: valid.length ? Math.round(totalRevenue / valid.length) : 0,
    };
  },

  salesSeries(orders: Order[], period: SalesPeriod): SalesPoint[] {
    const valid = counted(orders);
    const today = startOfDay(Date.now());
    const buckets: { start: number; end: number; label: string }[] = [];

    if (period === "days") {
      for (let i = 13; i >= 0; i--) {
        const start = today - i * DAY;
        const d = new Date(start);
        buckets.push({ start, end: start + DAY, label: `${d.getDate()}/${d.getMonth() + 1}` });
      }
    } else if (period === "weeks") {
      for (let i = 11; i >= 0; i--) {
        const end = today + DAY - i * 7 * DAY;
        const start = end - 7 * DAY;
        buckets.push({
          start,
          end,
          label: new Date(start).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
        });
      }
    } else {
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        buckets.push({
          start: start.getTime(),
          end: end.getTime(),
          label: start.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
        });
      }
    }

    return buckets.map((b) => {
      const inside = valid.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= b.start && t < b.end;
      });
      return { label: b.label, revenue: inside.reduce((s, o) => s + o.total, 0), orders: inside.length };
    });
  },

  statusDistribution(orders: Order[]): DistributionSlice[] {
    const group = (statuses: Order["status"][]) => orders.filter((o) => statuses.includes(o.status)).length;
    return [
      { name: `${ORDER_STATUS_LABELS.new} / ${ORDER_STATUS_LABELS.pending}`, value: group(["new", "pending"]) },
      { name: "En cours", value: group(["confirmed", "preparing", "shipping"]) },
      { name: ORDER_STATUS_LABELS.delivered + "s", value: group(["delivered"]) },
      { name: ORDER_STATUS_LABELS.cancelled + "s", value: group(["cancelled"]) },
    ];
  },

  categoryDistribution(orders: Order[], categories: Category[]): DistributionSlice[] {
    const totals = new Map<string, number>();
    for (const o of counted(orders))
      for (const it of o.items) totals.set(it.categoryId, (totals.get(it.categoryId) ?? 0) + it.unitPrice * it.quantity);
    return categories
      .map((c) => ({ name: c.name.replace("Parfums pour ", "").replace("Parfums ", ""), value: totals.get(c.id) ?? 0 }))
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);
  },

  topProducts(orders: Order[], limit = 5): TopProduct[] {
    const map = new Map<string, TopProduct>();
    for (const o of counted(orders))
      for (const it of o.items) {
        const cur = map.get(it.productId) ?? {
          productId: it.productId,
          name: it.name,
          image: it.image,
          quantity: 0,
          revenue: 0,
        };
        cur.quantity += it.quantity;
        cur.revenue += it.quantity * it.unitPrice;
        map.set(it.productId, cur);
      }
    return [...map.values()].sort((a, b) => b.quantity - a.quantity).slice(0, limit);
  },

  transactions(orders: Order[], limit = 6): Transaction[] {
    return orders.slice(0, limit).map((o) => ({
      id: `trx_${o.id}`,
      orderId: o.id,
      orderNumber: o.number,
      customerName: `${o.customer.firstName} ${o.customer.lastName}`,
      method: o.paymentMethod,
      amount: o.total,
      status: o.paymentStatus,
      date: o.createdAt,
    }));
  },

  paymentTotals(orders: Order[]) {
    return {
      collected: orders.filter((o) => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0),
      pending: orders.filter((o) => o.paymentStatus === "pending" && o.status !== "cancelled").reduce((s, o) => s + o.total, 0),
      refunded: orders.filter((o) => o.paymentStatus === "refunded").reduce((s, o) => s + o.total, 0),
    };
  },
};
