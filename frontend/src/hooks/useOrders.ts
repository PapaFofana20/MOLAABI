import { useCallback, useEffect, useMemo } from "react";
import { customerService } from "@/services/customerService";
import { orderSelectors, orderService } from "@/services/orderService";
import { useStore } from "./useStore";

export function useOrders() {
  const orders = useStore(orderService.store);
  const getById = useCallback((id: string) => orderSelectors.byId(orders, id), [orders]);
  const getByNumber = useCallback((n: string) => orderSelectors.byNumber(orders, n), [orders]);

  useEffect(() => {
    orderService.loadOrders();
  }, []);

  return {
    orders,
    getById,
    getByNumber,
    create: orderService.create,
    updateStatus: orderService.updateStatus,
    updatePaymentStatus: orderService.updatePaymentStatus,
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
