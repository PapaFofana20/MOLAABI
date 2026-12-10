import { useMemo, useState } from "react";
import { CategoryBars } from "@/components/dashboard/CategoryBars";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { StatCard } from "@/components/dashboard/StatCard";
import { TopProductsCard } from "@/components/dashboard/TopProductsCard";
import { AdminCard } from "@/components/ui/AdminCard";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { salesPeriodOptions } from "@/data/dashboard";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useOrders } from "@/hooks/useOrders";
import type { PaymentMethod } from "@/types/order";
import type { SalesPeriod } from "@/types/dashboard";
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<SalesPeriod>("months");
  const a = useAnalytics(period);
  const { orders } = useOrders();

  const periodRevenue = a.series.reduce((s, p) => s + p.revenue, 0);
  const periodOrders = a.series.reduce((s, p) => s + p.orders, 0);
  const basket = periodOrders ? Math.round(periodRevenue / periodOrders) : 0;
  const label = salesPeriodOptions.find((o) => o.id === period)?.label ?? "";

  const methods = useMemo(() => {
    const totals: Record<PaymentMethod, number> = { wave: 0, orange_money: 0, cash_on_delivery: 0 };
    orders.filter((o) => o.status !== "cancelled").forEach((o) => (totals[o.paymentMethod] += o.total));
    const sum = Object.values(totals).reduce((s, v) => s + v, 0) || 1;
    return (Object.keys(totals) as PaymentMethod[]).map((m) => ({ method: m, amount: totals[m], pct: Math.round((totals[m] / sum) * 100) }));
  }, [orders]);

  return (
    <>
      <PageHeader
        title="Statistiques"
        description="Performances commerciales calculées à partir des commandes."
        actions={<SegmentedControl label="Période" options={salesPeriodOptions} value={period} onChange={setPeriod} />}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <div className="col-span-2 lg:col-span-1"><StatCard icon="payments" label={`Chiffre d'affaires (${label})`} value={formatCurrency(periodRevenue)} tone="gold" /></div>
        <StatCard icon="receipt_long" label={`Commandes (${label})`} value={String(periodOrders)} />
        <StatCard icon="shopping_basket" label="Panier moyen" value={formatCurrency(basket)} />
        <StatCard icon="trending_up" label="Croissance mensuelle" value={`${a.overview.monthRevenueDelta >= 0 ? "+" : ""}${a.overview.monthRevenueDelta}%`} tone="dark" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <AdminCard title="Ventes par période" subtitle="Chiffre d'affaires en FCFA" icon="show_chart">
          <SalesChart data={a.series} />
        </AdminCard>
        <AdminCard title="Commandes par période" subtitle="Nombre de commandes" icon="bar_chart">
          <SalesChart data={a.series} metric="orders" variant="bar" />
        </AdminCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <TopProductsCard products={a.topProducts} />
        <AdminCard title="Répartition des catégories" subtitle="Part du chiffre d'affaires" icon="pie_chart">
          <CategoryBars data={a.categoryDistribution} />
        </AdminCard>
      </div>

      <AdminCard title="Suivi des paiements" subtitle="Encaissements, en attente et remboursements" icon="account_balance_wallet" className="mt-5">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { label: "Encaissé", value: a.payments.collected, icon: "check_circle" },
            { label: "En attente", value: a.payments.pending, icon: "hourglass_top" },
            { label: "Remboursé", value: a.payments.refunded, icon: "undo" },
          ].map((p) => (
            <div key={p.label} className="rounded-3xl bg-champagne/60 p-5">
              <Icon name={p.icon} filled className="text-[24px] text-gold-deep" />
              <p className="mt-3 text-sm text-brown/65">{p.label}</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight">{formatCurrency(p.value)}</p>
            </div>
          ))}
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {methods.map((m) => (
            <li key={m.method} className="flex min-w-0 items-center gap-4 rounded-3xl border border-gold/25 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-champagne text-gold-deep"><Icon name={PAYMENT_METHOD_ICONS[m.method]} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{PAYMENT_METHOD_LABELS[m.method]}</p>
                <p className="text-xs text-brown/60">{formatCurrency(m.amount)}</p>
              </div>
              <span className="text-lg font-extrabold">{m.pct}%</span>
            </li>
          ))}
        </ul>
      </AdminCard>
    </>
  );
}
