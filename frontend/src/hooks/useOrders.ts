import { useCallback, useEffect, useMemo, useRef } from "react";
import { authService } from "@/services/authService";
import { customerService } from "@/services/customerService";
import { orderLoad } from "@/services/loadingState";
import { orderSelectors, orderService } from "@/services/orderService";
import { useStore } from "./useStore";

export function useOrders() {
  const orders = useStore(orderService.store);
  const load = useStore(orderLoad);
  const session = useStore(authService.store);
  const wasAuthenticated = useRef(false);
  const getById = useCallback((id: string) => orderSelectors.byId(orders, id), [orders]);
  const getByNumber = useCallback((n: string) => orderSelectors.byNumber(orders, n), [orders]);

  useEffect(() => {
    // Les commandes privées ne sont accessibles qu'à une session admin :
    // charger au montage si elle existe déjà, puis à chaque transition false -> true.
    const authenticated = session !== null;
    if (authenticated && !wasAuthenticated.current) void orderService.loadOrders();
    wasAuthenticated.current = authenticated;
  }, [session]);

  return {
    orders,
    // Même règle que useProducts : une erreur de chargement n'est pas un
    // chargement sans fin.
    loading: load.loading || (!load.loaded && !load.error),
    error: load.error,
    reload: orderService.reloadOrders,
    getById,
    getByNumber,
    create: orderService.create,
    updateStatus: orderService.updateStatus,
    updatePaymentStatus: orderService.updatePaymentStatus,
    remove: orderService.remove,
  };
}

export function useCustomers() {
  const { orders } = useOrders();
  const customers = useMemo(() => customerService.fromOrders(orders), [orders]);
  return {
    customers,
    ordersOf: (customerId: string) => customerService.ordersOf(orders, customerId),
  };
}
