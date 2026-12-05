import { Link } from "react-router-dom";
import { OrderStatusBadge } from "@/components/admin-orders/OrderBadges";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import type { Customer } from "@/types/customer";
import type { Order } from "@/types/order";
import { ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDate } from "@/utils/formatDate";

interface CustomerDetailsModalProps {
  customer: Customer | null;
  orders: Order[];
  onClose: () => void;
}

export function CustomerDetailsModal({ customer, orders, onClose }: CustomerDetailsModalProps) {
  return (
    <Modal
      open={!!customer}
      onClose={onClose}
      tone="admin"
      size="md"
      title={customer?.name ?? ""}
      description={customer ? `${customer.city}, ${customer.region}` : undefined}
      footer={<Button shape="pill" onClick={onClose}>Fermer</Button>}
    >
      {customer && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Commandes", value: String(customer.ordersCount) },
              { label: "Total achats", value: formatCurrency(customer.totalSpent) },
              { label: "Dernière commande", value: formatDate(customer.lastOrderAt) },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-champagne/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brown/55">{s.label}</p>
                <p className="mt-1 text-sm font-extrabold">{s.value}</p>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 text-sm">
            <p className="flex items-center gap-2"><Icon name="call" className="text-[18px] text-gold-deep" />{customer.phone}</p>
            <p className="flex items-center gap-2"><Icon name="mail" className="text-[18px] text-gold-deep" />{customer.email ?? "E-mail non renseigné"}</p>
          </div>
          <div>
            <p className="mb-2 text-sm font-bold">Historique des commandes</p>
            <ul className="divide-y divide-gold/20 rounded-2xl border border-gold/25">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link to={ROUTES.admin.order(o.id)} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-champagne/50">
                    <span>
                      <span className="font-bold">{o.number}</span>
                      <span className="ml-2 text-xs text-brown/55">{formatDate(o.createdAt)}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums">{formatCurrency(o.total)}</span>
                      <OrderStatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
