import { useState } from "react";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { TextArea, TextInput } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { useCategories, useProducts } from "@/hooks/useProducts";
import { productService } from "@/services/productService";

export default function CategoriesPage() {
  const categories = useCategories();
  const { products } = useProducts();
  const toast = useToast();

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 120) {
      return toast({ title: "Nom invalide", description: "Le nom doit contenir entre 2 et 120 caractères.", icon: "error" });
    }
    if (tagline.trim().length > 200) {
      return toast({ title: "Sous-titre trop long", description: "200 caractères maximum.", icon: "error" });
    }
    if (description.trim().length > 4000) {
      return toast({ title: "Description trop longue", description: "4 000 caractères maximum.", icon: "error" });
    }
    setSaving(true);
    try {
      // Pas de tagline ni d'image fabriquée : le serveur décide de leurs valeurs.
      await productService.createCategory({ name: cleanName, tagline: tagline.trim() || undefined, description: description.trim() || undefined });
      toast({ title: "Catégorie créée avec succès." });
      setName("");
      setTagline("");
      setDescription("");
    } catch (error) {
      toast({
        title: "Création impossible",
        description: error instanceof Error ? error.message : "La catégorie n'a pas pu être créée.",
        icon: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    const usedCount = products.filter((p) => p.categoryId === id).length;
    if (usedCount > 0) {
      toast({ title: `Impossible de supprimer "${catName}"`, description: `${usedCount} produit(s) y sont associés.`, icon: "error" });
      return;
    }
    try {
      await productService.deleteCategory(id);
      toast({ title: `Catégorie "${catName}" supprimée.` });
    } catch (error) {
      toast({
        title: "Suppression impossible",
        description: error instanceof Error ? error.message : "La catégorie n'a pas pu être supprimée.",
        icon: "error",
      });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Catégories"
        description="Créez et gérez les catégories de produits disponibles dans la boutique."
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <AdminCard className="lg:col-span-5" title="Nouvelle catégorie">
          <form onSubmit={handleSubmit} className="space-y-5">
            <TextInput
              label="Nom de la catégorie"
              name="categoryName"
              placeholder="Ex : Huiles parfumées"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <TextInput
              label="Sous-titre"
              name="categoryTagline"
              placeholder="Ex : Essences pures"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
            <TextArea
              label="Description"
              name="categoryDescription"
              rows={3}
              placeholder="Courte description de la catégorie..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button type="submit" disabled={saving || !name.trim()} className="w-full">
              {saving ? "Création..." : "Créer la catégorie"}
            </Button>
          </form>
        </AdminCard>

        <AdminCard className="lg:col-span-7" title={`Catégories existantes (${categories.length})`}>
          <ul className="divide-y divide-gold/20">
            {categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <li key={cat.id} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div>
                    <p className="font-medium text-brown">{cat.name}</p>
                    <p className="text-xs text-brown/60">
                      {cat.tagline} · {count} produit{count > 1 ? "s" : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id, cat.name)}
                    aria-label={`Supprimer ${cat.name}`}
                    className="rounded-full p-2 text-brown/50 transition-colors hover:bg-champagne hover:text-brown"
                  >
                    <Icon name="delete" className="text-[20px]" />
                  </button>
                </li>
              );
            })}
          </ul>
        </AdminCard>
      </div>
    </div>
  );
}
