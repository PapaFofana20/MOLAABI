import type { Customer } from "@/types/customer";
import type { Order } from "@/types/order";
import { digits } from "@/utils/helpers";

/**
 * Il n'existe aucun compte client : la liste est construite à partir des
 * informations saisies lors des commandes (regroupées par numéro de téléphone).
 */
export const customerService = {
  fromOrders(orders: Order[]): Customer[] {
    const map = new Map<string, Customer>();
    // Les commandes sont triées de la plus récente à la plus ancienne
    for (const order of orders) {
      const id = digits(order.customer.phone);
      const spent = order.status === "cancelled" ? 0 : order.total;
      const existing = map.get(id);
      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpent += spent;
        if (!existing.email && order.customer.email) existing.email = order.customer.email;
        if (new Date(order.createdAt) > new Date(existing.lastOrderAt)) existing.lastOrderAt = order.createdAt;
      } else {
        map.set(id, {
          id,
          name: `${order.customer.firstName} ${order.customer.lastName}`,
          phone: order.customer.phone,
          email: order.customer.email,
          city: order.delivery.city,
          region: order.delivery.region,
          ordersCount: 1,
          totalSpent: spent,
          lastOrderAt: order.createdAt,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.totalSpent - a.totalSpent);
  },

  ordersOf(orders: Order[], customerId: string): Order[] {
    return orders.filter((o) => digits(o.customer.phone) === customerId);
  },
};
