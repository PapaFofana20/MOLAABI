import { useCallback, useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ProductForm } from "@/components/admin-products/ProductForm";
import { useProducts } from "@/hooks/useProducts";
import { useSimulatedLoading } from "@/hooks/useProducts";
import type { ProductInput } from "@/types/product";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { ROUTES } from "@/utils/constants";

export default function ProductEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const loading = useSimulatedLoading(450);
  const { products, categories, create, update } = useProducts();
  const [saving, setSaving] = useState(false);

  const product = id ? products.find((p) => p.id === id) : undefined;
  const isEdit = !!product;

  useEffect(() => {
    if (id && !product && !loading) {
      toast({ title: "Produit introuvable", icon: "error" });
      navigate(ROUTES.admin.products, { replace: true });
    }
  }, [id, product, loading, navigate, toast]);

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
      } catch {
        toast({ title: "Erreur lors de l'enregistrement", icon: "error" });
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

      {product && (
        <ProductForm
          initial={product}
          categories={categories}
          submitting={saving}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.admin.products, { replace: true })}
          submitLabel={isEdit ? "Enregistrer les modifications" : "Créer le produit"}
        />
      )}

      {!product && (
        <ProductForm
          initial={undefined}
          categories={categories}
          submitting={saving}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.admin.products, { replace: true })}
          submitLabel="Créer le produit"
        />
      )}
    </>
  );
}
