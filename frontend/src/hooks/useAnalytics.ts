import { useMemo } from "react";
import { analyticsService } from "@/services/analyticsService";
import type { SalesPeriod } from "@/types/dashboard";
import { useOrders } from "./useOrders";
import { useProducts } from "./useProducts";

export function useAnalytics(period: SalesPeriod = "months") {
  const { orders } = useOrders();
  const { products, categories } = useProducts();
  return useMemo(
    () => ({
      overview: analyticsService.overview(orders, products),
      series: analyticsService.salesSeries(orders, period),
      statusDistribution: analyticsService.statusDistribution(orders),
      categoryDistribution: analyticsService.categoryDistribution(orders, categories),
      topProducts: analyticsService.topProducts(orders, 5),
      transactions: analyticsService.transactions(orders, 6),
      payments: analyticsService.paymentTotals(orders),
    }),
    [orders, products, categories, period],
  );
}
