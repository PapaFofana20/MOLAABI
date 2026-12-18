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
import { adminLoad, productService } from "@/services/productService";
import { IN_STOCK_QUANTITY } from "@/utils/constants";

type Filter = "all" | "available" | "out";

/**
 * Page « Stocks ».
 *
 * La boutique raisonne en disponibilité, pas en unités : chaque produit est
 * soit en stock, soit en rupture. Aucune quantité n'est saisie ni affichée ;
 * le bouton de chaque ligne bascule simplement le statut.
 */
export default function InventoryPage() {
  const products = useStore(productService.store);
  const categories = useStore(productService.categoryStore);
  const load = useStore(adminLoad);
  // Une erreur n'est pas un chargement sans fin (voir hooks/useProducts).
  const loading = load.loading || (!load.loaded && !load.error);
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");

  // Vue administration : tous les statuts, y compris brouillons et archivés.
  useEffect(() => {
    void productService.loadAdminProducts();
  }, []);

  const active = useMemo(() => products.filter((p) => p.status !== "archived"), [products]);
  const available = active.filter((p) => p.stock > 0);
  const out = active.filter((p) => p.stock === 0);
  const rows = filter === "all" ? active : filter === "available" ? available : out;

  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const update = async (id: string, inStock: boolean) => {
    if (updatingId) return;
    setUpdatingId(id);
    try {
      await productService.setStock(id, inStock ? IN_STOCK_QUANTITY : 0);
      toast({
        title: inStock ? "Produit remis en stock" : "Produit passé en rupture",
      });
    } catch (error) {
      toast({
        title: "Mise à jour impossible",
        description: error instanceof Error ? error.message : "Le stock n'a pas été modifié.",
        icon: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <PageHeader title="Stocks" description="Indiquez si vos produits sont disponibles ou en rupture." />

      <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5">
        <StatCard icon="check_circle" label="Disponibles" value={String(available.length)} hint="Produits en stock" />
        <StatCard icon="block" label="En rupture" value={String(out.length)} hint="À réapprovisionner" tone="dark" />
        <StatCard icon="inventory_2" label="Produits actifs" value={String(active.length)} hint="Hors archives" />
      </div>

      {loading && <p role="status" className="mb-5 text-sm text-brown/60">Chargement des stocks…</p>}

      {out.length > 0 && (
        <div role="alert" className="mb-5 flex items-start gap-4 rounded-[1.75rem] border border-gold-deep/50 bg-champagne p-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold-deep text-ivory"><Icon name="notification_important" className="text-[22px]" /></span>
          <div>
            <p className="font-bold">Alertes de stock</p>
            <p className="mt-1 text-sm text-brown/75">
              {out.length} produit{out.length > 1 ? "s" : ""} en rupture de stock ({out.map((p) => p.name).join(", ")}).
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
              { id: "out", label: `En rupture (${out.length})` },
            ]}
          />
        </div>
        {rows.length === 0 ? (
          <EmptyState tone="admin" icon="inventory_2" title="Rien à afficher" description="Aucun produit dans cette catégorie de stock." />
        ) : (
          <ul className="space-y-3">
            {rows.map((p) => (
              <StockRow key={p.id} product={p} categoryName={categories.find((c) => c.id === p.categoryId)?.name} onChange={update} busy={updatingId === p.id} />
            ))}
          </ul>
        )}
      </AdminCard>
    </>
  );
}
