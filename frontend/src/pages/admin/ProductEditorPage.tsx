import { useCallback, useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ProductForm } from "@/components/admin-products/ProductForm";
import { useProducts } from "@/hooks/useProducts";
import type { ProductInput } from "@/types/product";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { ROUTES } from "@/utils/constants";

export default function ProductEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { products, categories, loading, error: loadError, create, update } = useProducts();
  const [saving, setSaving] = useState(false);

  const product = id ? products.find((p) => p.id === id) : undefined;
  const isEdit = !!product;

  useEffect(() => {
    if (id && !product && !loading && !loadError) {
      toast({ title: "Produit introuvable", icon: "error" });
      navigate(ROUTES.admin.products, { replace: true });
    }
  }, [id, product, loading, loadError, navigate, toast]);

  const handleSubmit = useCallback(
    async (values: ProductInput) => {
      setSaving(true);
      try {
        if (isEdit && product) {
          await update(product.id, values);
          toast({ title: "Produit mis à jour", description: values.name });
        } else {
          await create(values);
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
    [isEdit, product, create, update, navigate, toast]
  );

  if (loading) return null;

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
        <p role="alert" className="mb-5 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{loadError}</p>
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
