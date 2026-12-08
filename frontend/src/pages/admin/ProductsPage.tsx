import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ProductStatusBadge } from "@/components/admin-products/ProductStatusBadge";
import { StockBadge } from "@/components/admin-inventory/StockBadge";
import { PriceTag } from "@/components/products/PriceTag";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useStore } from "@/hooks/useStore";
import { productLoad } from "@/services/loadingState";
import { productService } from "@/services/productService";
import type { Product, ProductStatus } from "@/types/product";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { formatDate } from "@/utils/formatDate";

type Filter = "all" | ProductStatus;

export default function ProductsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const products = useStore(productService.store);
  const categories = useStore(productService.categoryStore);
  const load = useStore(productLoad);
  const loading = load.loading || !load.loaded;
  const loadError = load.error;
  // Administration : charger TOUS les statuts, pas seulement les produits publiés.
  useEffect(() => {
    void productService.loadAdminProducts();
  }, []);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(
    () => ({
      all: products.length,
      published: products.filter((p) => p.status === "published").length,
      draft: products.filter((p) => p.status === "draft").length,
      archived: products.filter((p) => p.status === "archived").length,
    }),
    [products],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => (filter === "all" ? true : p.status === filter))
      .filter((p) => (category === "all" ? true : p.categoryId === category))
      .filter((p) => (q ? `${p.name} ${p.sku}`.toLowerCase().includes(q) : true))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [products, filter, category, query]);

  const showError = (error: unknown) =>
    toast({ title: "Erreur", description: error instanceof Error ? error.message : "Opération impossible", icon: "error" });

  const changeStatus = async (p: Product, status: ProductStatus, message: string) => {
    try {
      await productService.setStatus(p.id, status);
      toast({ title: message, description: p.name });
    } catch (error) {
      showError(error);
    }
  };

  const columns: Column<Product>[] = [
    {
      key: "product",
      header: "Produit",
      cell: (p) => (
        <div className="flex items-center gap-3.5">
          <img src={p.images[0] || undefined} alt="" className="size-14 shrink-0 rounded-2xl bg-champagne object-cover" />
          <div className="min-w-0">
            <p className="truncate font-bold text-brown">{p.name}</p>
            <p className="text-xs text-brown/55">{p.sku}</p>
          </div>
        </div>
      ),
    },
    { key: "category", header: "Catégorie", cell: (p) => categories.find((c) => c.id === p.categoryId)?.name ?? "—" },
    { key: "price", header: "Prix", cell: (p) => <PriceTag product={p} align="left" /> },
    { key: "stock", header: "Stock", cell: (p) => <StockBadge stock={p.stock} /> },
    { key: "status", header: "Statut", cell: (p) => <ProductStatusBadge status={p.status} /> },
    { key: "date", header: "Création", hideOnMobile: true, cell: (p) => <span className="whitespace-nowrap text-brown/70">{formatDate(p.createdAt)}</span> },
  ];

  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "Tous" },
    { id: "published", label: "Publiés" },
    { id: "draft", label: "Brouillons" },
    { id: "archived", label: "Archivés" },
  ];

  return (
    <>
      <PageHeader
        title="Produits"
        description="Gérez votre catalogue : publication, stock, prix et visuels."
        actions={<Button shape="pill" icon="add" to={ROUTES.admin.newProduct}>Ajouter un produit</Button>}
      />

      <AdminCard>
        {loadError && (
          <div role="alert" className="error-banner mb-5 flex items-center justify-between gap-3 rounded-xl p-3 text-sm">
            <span>{loadError}</span>
            <button type="button" onClick={() => void productService.reloadAdminProducts()} className="shrink-0 font-bold underline">Réessayer</button>
          </div>
        )}
        <div className="mb-6 flex flex-col gap-4">
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                aria-pressed={filter === t.id}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors",
                  filter === t.id ? "bg-gold-deep text-ivory shadow-soft" : "bg-champagne/70 text-brown/75 hover:text-brown",
                )}
              >
                {t.label}
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", filter === t.id ? "bg-ivory/25" : "bg-ivory")}>{counts[t.id]}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_240px]">
            <div className="relative">
              <label htmlFor="product-search" className="sr-only">Rechercher un produit</label>
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-gold-deep" />
              <input
                id="product-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher par nom ou référence…"
                className="w-full rounded-full border border-gold/50 bg-ivory py-3 pl-12 pr-4 text-sm font-medium outline-none focus:border-gold-deep"
              />
            </div>
            <div className="relative">
              <label htmlFor="category-filter" className="sr-only">Catégorie</label>
              <select
                id="category-filter"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none rounded-full border border-gold/50 bg-ivory py-3 pl-4 pr-10 text-sm font-medium outline-none focus:border-gold-deep"
              >
                <option value="all">Toutes les catégories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gold-deep" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3" role="status" aria-label="Chargement">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[76px] rounded-3xl" />)}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState tone="admin" icon="inventory_2" title="Aucun produit" description="Aucun produit ne correspond à vos critères." action={<Button shape="pill" variant="secondary" onClick={() => { setFilter("all"); setQuery(""); setCategory("all"); }}>Réinitialiser</Button>} />
        ) : (
          <DataTable
            caption="Liste des produits"
            rows={rows}
            columns={columns}
            rowKey={(p) => p.id}
            onRowClick={(p) => navigate(ROUTES.admin.editProduct(p.id))}
            actions={(p) => (
              <ActionMenu
                label={`Actions pour ${p.name}`}
                items={[
                  { label: "Modifier", icon: "edit", onClick: () => navigate(ROUTES.admin.editProduct(p.id)) },
                  { label: "Prévisualiser", icon: "visibility", onClick: () => window.open(`${window.location.origin}${ROUTES.product(p.slug)}`, "_blank", "noopener,noreferrer") },
                  {
                    label: "Dupliquer",
                    icon: "content_copy",
                    onClick: async () => {
                      try {
                        await productService.duplicate(p.id);
                        toast({ title: "Produit dupliqué", description: "Une copie a été créée en brouillon." });
                      } catch (error) {
                        showError(error);
                      }
                    },
                  },
                  { label: "Publier", icon: "publish", hidden: p.status === "published", divider: true, onClick: () => changeStatus(p, "published", "Produit publié — visible dans la boutique") },
                  { label: "Dépublier", icon: "unpublished", hidden: p.status !== "published", divider: true, onClick: () => changeStatus(p, "draft", "Produit dépublié — retiré de la boutique") },
                  { label: "Archiver", icon: "inventory", hidden: p.status === "archived", onClick: () => changeStatus(p, "archived", "Produit archivé") },
                  { label: "Supprimer", icon: "delete", divider: true, onClick: () => setToDelete(p) },
                ]}
              />
            )}
          />
        )}
        {!loading && rows.length > 0 && <p className="mt-5 text-xs text-brown/55">{rows.length} produit{rows.length > 1 ? "s" : ""} affiché{rows.length > 1 ? "s" : ""} sur {products.length}</p>}
      </AdminCard>

      <ConfirmDialog
        open={!!toDelete}
        title="Supprimer ce produit ?"
        description={`« ${toDelete?.name} » sera définitivement supprimé du catalogue. Les commandes passées resteront inchangées.`}
        confirmLabel="Supprimer"
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          setDeleting(true);
          try {
            await productService.remove(toDelete.id);
            toast({ title: "Produit supprimé", description: toDelete.name });
            setToDelete(null);
          } catch (error) {
            showError(error);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </>
  );
}
