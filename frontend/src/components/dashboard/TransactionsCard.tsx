import { Link } from "react-router-dom";
import { PaymentStatusBadge } from "@/components/admin-orders/OrderBadges";
import { AdminCard } from "@/components/ui/AdminCard";
import { Icon } from "@/components/ui/Icon";
import type { Transaction } from "@/types/dashboard";
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS, ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatRelative } from "@/utils/formatDate";

export function TransactionsCard({ transactions, className }: { transactions: Transaction[]; className?: string }) {
  return (
    <AdminCard
      title="Dernières transactions"
      icon="account_balance_wallet"
      className={className}
      action={
        <Link to={ROUTES.admin.orders} className="flex size-10 items-center justify-center rounded-full border border-gold/40 text-brown hover:bg-champagne" aria-label="Voir toutes les commandes">
          <Icon name="arrow_outward" className="text-[20px]" />
        </Link>
      }
    >
      <ul className="divide-y divide-gold/20">
        {transactions.map((t) => (
          <li key={t.id}>
            <Link to={ROUTES.admin.order(t.orderId)} className="flex items-center gap-3 py-3.5 transition-colors hover:opacity-80">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-champagne text-gold-deep">
                <Icon name={PAYMENT_METHOD_ICONS[t.method]} className="text-[22px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-brown">{t.customerName}</p>
                <p className="truncate text-xs text-brown/60">
                  {PAYMENT_METHOD_LABELS[t.method]} · {formatRelative(t.date)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <p className="text-sm font-extrabold tabular-nums text-brown">{t.status === "refunded" ? "−" : "+"}{formatCurrency(t.amount)}</p>
                <PaymentStatusBadge status={t.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </AdminCard>
  );
}
