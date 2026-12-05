import { useMemo, useState } from "react";
import { CustomerDetailsModal } from "@/components/admin-customers/CustomerDetailsModal";
import { StatCard } from "@/components/dashboard/StatCard";
import { AdminCard } from "@/components/ui/AdminCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCustomers } from "@/hooks/useOrders";
import { useSimulatedLoading } from "@/hooks/useProducts";
import type { Customer } from "@/types/customer";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDate } from "@/utils/formatDate";

export default function CustomersPage() {
  const loading = useSimulatedLoading(450);
  const { customers, ordersOf } = useCustomers();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => (q ? `${c.name} ${c.phone} ${c.email ?? ""}`.toLowerCase().includes(q) : true));
  }, [customers, query]);

  const totalSpent = customers.reduce((s, c) => s + c.totalSpent, 0);
  const returning = customers.filter((c) => c.ordersCount > 1).length;

  const columns: Column<Customer>[] = [
    {
      key: "name",
      header: "Client",
      cell: (c) => (
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-champagne font-bold text-gold-deep">{c.name.charAt(0)}</span>
          <div className="min-w-0">
            <p className="truncate font-bold">{c.name}</p>
            <p className="text-xs text-brown/55">{c.city}</p>
          </div>
        </div>
      ),
    },
    { key: "phone", header: "Téléphone", cell: (c) => <span className="whitespace-nowrap">{c.phone}</span> },
    { key: "email", header: "E-mail", hideOnMobile: true, cell: (c) => c.email ?? <span className="text-brown/40">—</span> },
    { key: "orders", header: "Commandes", cell: (c) => <span className="font-bold">{c.ordersCount}</span> },
    { key: "spent", header: "Total achats", align: "right", cell: (c) => <span className="whitespace-nowrap font-bold tabular-nums">{formatCurrency(c.totalSpent)}</span> },
    { key: "last", header: "Dernière commande", cell: (c) => <span className="whitespace-nowrap text-brown/70">{formatDate(c.lastOrderAt)}</span> },
  ];

  return (
    <>
      <PageHeader title="Clients" description="Les clients sont enregistrés à partir des informations saisies lors de leurs commandes — aucun compte n'est créé." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon="group" label="Clients" value={String(customers.length)} />
        <StatCard icon="repeat" label="Clients fidèles" value={String(returning)} hint="2 commandes ou plus" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard icon="payments" label="Valeur cumulée" value={formatCurrency(totalSpent)} tone="gold" />
        </div>
      </div>
      <AdminCard>
        <div className="relative mb-6">
          <label htmlFor="customer-search" className="sr-only">Rechercher un client</label>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-gold-deep" />
          <input
            id="customer-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par nom, téléphone ou e-mail…"
            className="w-full rounded-full border border-gold/50 bg-ivory py-3 pl-12 pr-4 text-sm font-medium outline-none focus:border-gold-deep"
          />
        </div>
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Chargement">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-3xl" />)}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState tone="admin" icon="group" title="Aucun client" description="Aucun client ne correspond à votre recherche." />
        ) : (
          <DataTable caption="Liste des clients" rows={rows} columns={columns} rowKey={(c) => c.id} onRowClick={setSelected} />
        )}
      </AdminCard>
      <CustomerDetailsModal customer={selected} orders={selected ? ordersOf(selected.id) : []} onClose={() => setSelected(null)} />
    </>
  );
}
