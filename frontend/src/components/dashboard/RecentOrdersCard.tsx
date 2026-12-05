import { useNavigate } from "react-router-dom";
import { OrderStatusBadge } from "@/components/admin-orders/OrderBadges";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { Order } from "@/types/order";
import { ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDate } from "@/utils/formatDate";

const columns: Column<Order>[] = [
  {
    key: "number",
    header: "Commande",
    cell: (o) => (
      <div>
        <p className="font-bold text-brown">{o.number}</p>
        <p className="text-xs text-brown/55">{formatDate(o.createdAt)}</p>
      </div>
    ),
  },
  { key: "customer", header: "Client", cell: (o) => `${o.customer.firstName} ${o.customer.lastName}` },
  { key: "items", header: "Articles", hideOnMobile: true, cell: (o) => `${o.items.reduce((s, i) => s + i.quantity, 0)} article(s)` },
  { key: "total", header: "Total", align: "right", cell: (o) => <span className="font-bold tabular-nums">{formatCurrency(o.total)}</span> },
  { key: "status", header: "Statut", cell: (o) => <OrderStatusBadge status={o.status} /> },
];

export function RecentOrdersCard({ orders }: { orders: Order[] }) {
  const navigate = useNavigate();
  return (
    <AdminCard
      title="Dernières commandes"
      subtitle="Les plus récentes en premier"
      icon="receipt_long"
      action={<Button to={ROUTES.admin.orders} variant="soft" shape="pill" size="sm">Tout voir</Button>}
    >
      <DataTable
        caption="Dernières commandes"
        rows={orders}
        columns={columns}
        rowKey={(o) => o.id}
        onRowClick={(o) => navigate(ROUTES.admin.order(o.id))}
      />
    </AdminCard>
  );
}
