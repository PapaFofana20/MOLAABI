import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OrderStatusBadge, PaymentMethodLabel, PaymentStatusBadge } from "@/components/admin-orders/OrderBadges";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useOrders } from "@/hooks/useOrders";
import type { Order, OrderStatus } from "@/types/order";
import { cn } from "@/utils/cn";
import { ORDER_STATUS_LABELS, ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDate } from "@/utils/formatDate";

type Filter = "all" | OrderStatus;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "new", label: "Nouvelles" },
  { id: "pending", label: "En attente" },
  { id: "confirmed", label: "Confirmées" },
  { id: "preparing", label: "En préparation" },
  { id: "shipping", label: "En livraison" },
  { id: "delivered", label: "Livrées" },
  { id: "cancelled", label: "Annulées" },
];

const PAGE = 15;

export default function OrdersPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { orders, loading, error: loadError, remove, reload } = useOrders();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const [toDelete, setToDelete] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    orders.forEach((o) => (map[o.status] = (map[o.status] ?? 0) + 1));
    return map;
  }, [orders]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders
      .filter((o) => (filter === "all" ? true : o.status === filter))
      .filter((o) => (q ? `${o.number} ${o.customer.firstName} ${o.customer.lastName} ${o.customer.phone}`.toLowerCase().includes(q) : true));
  }, [orders, filter, query]);

  const confirmDelete = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    try {
      await remove(toDelete.id);
      toast({ title: "Commande supprimée", description: toDelete.number });
      setToDelete(null);
    } catch (error) {
      toast({
        title: "Suppression impossible",
        description: error instanceof Error ? error.message : "Réessayez plus tard.",
        icon: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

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
    {
      key: "customer",
      header: "Client",
      cell: (o) => (
        <div>
          <p className="font-semibold">{o.customer.firstName} {o.customer.lastName}</p>
          <p className="text-xs text-brown/55">{o.delivery.city}</p>
        </div>
      ),
    },
    {
      key: "items",
      header: "Produits",
      hideOnMobile: true,
      cell: (o) => (
        <div className="max-w-[210px] text-[13px] text-brown/80">
          <p className="truncate">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
        </div>
      ),
    },
    { key: "total", header: "Total", align: "right", cell: (o) => <span className="whitespace-nowrap font-bold tabular-nums">{formatCurrency(o.total)}</span> },
    { key: "method", header: "Paiement", hideOnMobile: true, cell: (o) => <PaymentMethodLabel method={o.paymentMethod} /> },
    { key: "pay", header: "Statut paiement", cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { key: "status", header: "Livraison", cell: (o) => <OrderStatusBadge status={o.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Commandes"
        description="Suivez, confirmez et expédiez les commandes de vos clients."
        actions={
          // La liste n'est chargée qu'une fois par session : sans ce bouton,
          // une commande reçue après l'ouverture du back-office restait
          // invisible jusqu'au rechargement complet de la page.
          <Button variant="secondary" shape="pill" icon="refresh" onClick={() => void reload()} disabled={loading}>
            Rafraîchir
          </Button>
        }
      />
      <AdminCard>
        {loadError && (
          <p role="alert" className="mb-5 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{loadError}</p>
        )}
        <div className="mb-6 space-y-4">
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { setFilter(f.id); setVisible(PAGE); }}
                aria-pressed={filter === f.id}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors",
                  filter === f.id ? "bg-gold-deep text-ivory shadow-soft" : "bg-champagne/70 text-brown/75 hover:text-brown",
                )}
              >
                {f.label}
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", filter === f.id ? "bg-ivory/25" : "bg-ivory")}>{counts[f.id] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="relative">
            <label htmlFor="order-search" className="sr-only">Rechercher une commande</label>
            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-gold-deep" />
            <input
              id="order-search"
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setVisible(PAGE); }}
              placeholder="Rechercher par numéro, client ou téléphone…"
              className="w-full rounded-full border border-gold/50 bg-ivory py-3 pl-12 pr-4 text-[16px] font-medium outline-none focus:border-gold-deep lg:text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3" role="status" aria-label="Chargement">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-3xl" />)}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState tone="admin" icon="receipt_long" title="Aucune commande" description={`Aucune commande « ${filter === "all" ? "" : ORDER_STATUS_LABELS[filter]} » ne correspond à votre recherche.`} />
        ) : (
          <>
            <DataTable
              caption="Liste des commandes"
              rows={rows.slice(0, visible)}
              columns={columns}
              rowKey={(o) => o.id}
              onRowClick={(o) => navigate(ROUTES.admin.order(o.id))}
              actions={(o) => (
                <button
                  type="button"
                  onClick={() => setToDelete(o)}
                  aria-label={`Supprimer la commande ${o.number}`}
                  className="inline-flex size-9 items-center justify-center rounded-full text-brown/45 transition-colors hover:bg-error-100 hover:text-error-800"
                >
                  <Icon name="delete" className="text-[20px]" />
                </button>
              )}
            />
            <div className="mt-6 flex flex-col items-center gap-3">
              <p className="text-xs text-brown/55">{Math.min(visible, rows.length)} sur {rows.length} commandes</p>
              {visible < rows.length && <Button variant="soft" shape="pill" onClick={() => setVisible((v) => v + PAGE)}>Voir plus</Button>}
            </div>
          </>
        )}
      </AdminCard>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer cette commande ?"
        description={
          toDelete
            ? `La commande ${toDelete.number} sera définitivement supprimée. Le stock de ses articles sera restitué, sauf si elle est annulée ou livrée. Cette action est irréversible.`
            : ""
        }
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        loading={deleting}
        onCancel={() => {
          if (!deleting) setToDelete(null);
        }}
        onConfirm={confirmDelete}
      />
    </>
  );
}
