import { useCallback, useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ProductForm } from "@/components/admin-products/ProductForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { useStore } from "@/hooks/useStore";
import { productLoad } from "@/services/loadingState";
import { productService } from "@/services/productService";
import type { ProductInput } from "@/types/product";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { ROUTES } from "@/utils/constants";

export default function ProductEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const products = useStore(productService.store);
  const categories = useStore(productService.categoryStore);
  const load = useStore(productLoad);
  const loadError = load.error;
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  // L'éditeur doit aussi trouver les brouillons et les produits archivés.
  useEffect(() => {
    let active = true;
    void productService.loadAdminProducts().finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const product = id ? products.find((p) => p.id === id) : undefined;
  const isEdit = !!product;

  useEffect(() => {
    if (id && ready && !product && !loadError) {
      toast({ title: "Produit introuvable", icon: "error" });
      navigate(ROUTES.admin.products, { replace: true });
    }
  }, [id, ready, product, loadError, navigate, toast]);

  const handleSubmit = useCallback(
    async (values: ProductInput) => {
      setSaving(true);
      try {
        if (isEdit && product) {
          await productService.update(product.id, values);
          toast({ title: "Produit mis à jour", description: values.name });
        } else {
          await productService.create(values);
          toast({ title: "Produit créé", description: values.name });
        }
        navigate(ROUTES.admin.products, { replace: true });
      } catch (error) {
        toast({
          title: "Erreur lors de l'enregistrement",
          description: error instanceof Error ? error.message : undefined,
          icon: "error",
        });
      } finally {
        setSaving(false);
      }
    },
    [isEdit, product, navigate, toast]
  );

  if (!ready) return (
    <div className="min-h-screen flex items-center justify-center">
      <Skeleton className="w-64 h-64" />
    </div>
  );

  return (
    <>
      <PageHeader
        title={isEdit ? "Modifier le produit" : "Nouveau produit"}
        description={isEdit ? `Modifiez « ${product?.name} ».` : "Créez une nouvelle fiche produit."}
        actions={
          <>
            <Button variant="secondary" shape="pill" to={ROUTES.admin.products}>
              Retour à la liste
            </Button>
          </>
        }
      />

      {loadError && (
        <div role="alert" className="error-banner mb-5 flex items-center justify-between gap-3 rounded-xl p-3 text-sm">
          <span>{loadError}</span>
          <button type="button" onClick={() => void productService.reloadAdminProducts()} className="shrink-0 font-bold underline">Réessayer</button>
        </div>
      )}

      <ProductForm
        key={product?.id ?? "new"}
        initial={product}
        categories={categories}
        submitting={saving}
        onSubmit={handleSubmit}
        onCancel={() => navigate(ROUTES.admin.products, { replace: true })}
        submitLabel={isEdit ? "Enregistrer les modifications" : "Créer le produit"}
      />
    </>
  );
}
