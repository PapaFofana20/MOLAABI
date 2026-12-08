import { useEffect, useMemo, useState } from "react";
import { StockRow } from "@/components/admin-inventory/StockRow";
import { StatCard } from "@/components/dashboard/StatCard";
import { AdminCard } from "@/components/ui/AdminCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useToast } from "@/components/ui/Toast";
import { useStore } from "@/hooks/useStore";
import { productLoad } from "@/services/loadingState";
import { productService } from "@/services/productService";
import { LOW_STOCK_THRESHOLD } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";

type Filter = "all" | "available" | "low" | "out";

export default function InventoryPage() {
  const products = useStore(productService.store);
  const categories = useStore(productService.categoryStore);
  const load = useStore(productLoad);
  const loading = load.loading || !load.loaded;
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");

  // Vue administration : tous les statuts, y compris brouillons et archivés.
  useEffect(() => {
    void productService.loadAdminProducts();
  }, []);

  const active = useMemo(() => products.filter((p) => p.status !== "archived"), [products]);
  const available = active.filter((p) => p.stock > LOW_STOCK_THRESHOLD);
  const low = active.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD);
  const out = active.filter((p) => p.stock === 0);
  const value = active.reduce((s, p) => s + p.stock * (p.salePrice ?? p.price), 0);

  const rows = (filter === "all" ? [...active] : filter === "available" ? available : filter === "low" ? low : out).sort((a, b) => a.stock - b.stock);

  const update = async (id: string, stock: number) => {
    await productService.setStock(id, stock);
    toast({ title: "Stock mis à jour", description: `Nouvelle quantité : ${stock}` });
  };

  return (
    <>
      <PageHeader title="Stocks" description="Visualisez les quantités disponibles et ajustez-les en un geste." />

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <StatCard icon="check_circle" label="Disponibles" value={String(available.length)} hint="Stock confortable" />
        <StatCard icon="warning" label="Stocks faibles" value={String(low.length)} hint={`${LOW_STOCK_THRESHOLD} unités ou moins`} tone="gold" />
        <StatCard icon="block" label="Épuisés" value={String(out.length)} hint="À réapprovisionner" tone="dark" />
        <StatCard icon="payments" label="Valeur du stock" value={formatCurrency(value)} />
      </div>

      {loading && <p role="status" className="mb-5 text-sm text-brown/60">Chargement des stocks…</p>}

      {(low.length > 0 || out.length > 0) && (
        <div role="alert" className="mb-5 flex items-start gap-4 rounded-[1.75rem] border border-gold-deep/50 bg-champagne p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold-deep text-ivory"><Icon name="notification_important" className="text-[22px]" /></span>
          <div>
            <p className="font-bold">Alertes de stock</p>
            <p className="mt-1 text-sm text-brown/75">
              {out.length > 0 && <>{out.length} produit{out.length > 1 ? "s" : ""} épuisé{out.length > 1 ? "s" : ""} ({out.map((p) => p.name).join(", ")}). </>}
              {low.length > 0 && <>{low.length} produit{low.length > 1 ? "s" : ""} en stock faible ({low.map((p) => p.name).join(", ")}).</>}
            </p>
          </div>
        </div>
      )}

      <AdminCard>
        <div className="mb-6 overflow-x-auto no-scrollbar">
          <SegmentedControl
            label="Filtrer les stocks"
            value={filter}
            onChange={setFilter}
            options={[
              { id: "all", label: `Tous (${active.length})` },
              { id: "available", label: `Disponibles (${available.length})` },
              { id: "low", label: `Faibles (${low.length})` },
              { id: "out", label: `Épuisés (${out.length})` },
            ]}
          />
        </div>
        {rows.length === 0 ? (
          <EmptyState tone="admin" icon="inventory_2" title="Rien à afficher" description="Aucun produit dans cette catégorie de stock." />
        ) : (
          <ul className="space-y-3">
            {rows.map((p) => (
              <StockRow key={p.id} product={p} categoryName={categories.find((c) => c.id === p.categoryId)?.name} onChange={update} />
            ))}
          </ul>
        )}
      </AdminCard>
    </>
  );
}
