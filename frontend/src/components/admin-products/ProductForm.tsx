import { useMemo, useState } from "react";
import { PriceTag } from "@/components/products/PriceTag";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { TextArea, TextInput } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/utils/cn";
import type { Category, ProductInput, ProductStatus } from "@/types/product";
import { IN_STOCK_QUANTITY, PRODUCT_STATUS_LABELS } from "@/utils/constants";
import { ImageManager } from "./ImageManager";

interface FormState {
  name: string;
  shortDescription: string;
  description: string;
  price: string;
  salePrice: string;
  categoryId: string;
  /** Statut de stock ("en_stock" / "rupture_stock") : la quantité réelle est conservée à l'enregistrement. */
  stock: string;
  sku: string;
  images: string[];
  status: ProductStatus;
  isNew: boolean;
  isBestSeller: boolean;
  volume: string;
  notes: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

export const FORM_ID = "product-form";

const statusInfo: Record<ProductStatus, { icon: string; text: string }> = {
  draft: { icon: "edit_note", text: "Enregistré mais invisible pour les clients." },
  published: { icon: "visibility", text: "Visible immédiatement dans la boutique." },
  archived: { icon: "inventory", text: "Conservé dans l'admin, retiré du catalogue." },
};

function toState(p: ProductInput | undefined, firstCategory: string): FormState {
  return {
    name: p?.name ?? "",
    shortDescription: p?.shortDescription ?? "",
    description: p?.description ?? "",
    price: p ? String(p.price) : "",
    // Un prix promotionnel à 0 est valide (produit offert) : ne pas le confondre
    // avec une absence de promotion.
    salePrice: p?.salePrice != null ? String(p.salePrice) : "",
    categoryId: p?.categoryId ?? firstCategory,
    // Le formulaire raisonne en statut ; une quantité > 0 correspond à « en stock ».
    stock: p ? ((p.stock ?? 0) > 0 ? "en_stock" : "rupture_stock") : "en_stock",
    sku: p?.sku ?? "",
    images: p?.images ?? [],
    status: p?.status ?? "draft",
    isNew: p?.isNew ?? false,
    isBestSeller: p?.isBestSeller ?? false,
    volume: p?.volume ?? "",
    notes: (p?.notes ?? []).join(", "),
  };
}

interface ProductFormProps {
  initial?: ProductInput;
  categories: Category[];
  submitting: boolean;
  onSubmit: (value: ProductInput) => void;
  onCancel: () => void;
  submitLabel: string;
}

export function ProductForm({ initial, categories, submitting, onSubmit, onCancel, submitLabel }: ProductFormProps) {
  const [form, setForm] = useState<FormState>(() => toState(initial, categories[0]?.id ?? ""));
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const generateSku = () => {
    const prefix = form.categoryId.slice(0, 3).toUpperCase();
    set("sku", `MOL-${prefix}-${String(Math.floor(100 + Math.random() * 900))}`);
  };

  const submit = () => {
    const e: Errors = {};
    const price = Number(form.price);
    const hasSale = form.salePrice.trim() !== "";
    const sale = hasSale ? Number(form.salePrice) : null;
    // Statut de stock → quantité : en édition, on conserve la quantité réelle
    // (le formulaire ne doit pas l'écraser à chaque enregistrement). Pour un
    // nouveau produit « en stock », on envoie la quantité technique dédiée :
    // aucun nombre n'est saisi ni affiché, seul le statut fait foi.
    const stockStatus = form.stock.trim();
    const nextInStock = stockStatus !== "rupture_stock";
    // `stock` n'est transmis QUE si l'administrateur a changé le statut. Sinon
    // la valeur figée au montage de la fiche écrasait les décrements de stock
    // survenus entre-temps (survente).
    const initialStock = initial?.stock ?? 0;
    const initialInStock = initial ? initialStock > 0 : null;
    const stockChanged = initialInStock === null || initialInStock !== nextInStock;
    const stock = nextInStock ? (initialStock > 0 ? initialStock : IN_STOCK_QUANTITY) : 0;
    const notes = form.notes.split(",").map((n) => n.trim()).filter(Boolean);

    const nameLength = form.name.trim().length;
    if (nameLength < 2 || nameLength > 160) e.name = "Le nom doit contenir entre 2 et 160 caractères.";
    // Description courte : optionnelle (min 5 si remplie)
    const shortLength = form.shortDescription.trim().length;
    if (shortLength > 0 && (shortLength < 5 || shortLength > 400)) e.shortDescription = "La courte description doit contenir entre 5 et 400 caractères.";
    // Description longue : optionnelle (min 20 si remplie)
    const descriptionLength = form.description.trim().length;
    if (descriptionLength > 0 && (descriptionLength < 20 || descriptionLength > 20000)) e.description = "La description doit contenir entre 20 et 20 000 caractères.";
    if (form.price.trim() === "" || !Number.isFinite(price) || price <= 0) e.price = "Indiquez un prix valide en FCFA.";
    // Une promotion à 0 est valide (produit offert) : seul un prix négatif ou
    // supérieur/égal au prix normal est refusé.
    if (hasSale && (sale === null || !Number.isFinite(sale) || sale < 0 || sale >= price)) {
      e.salePrice = "Le prix promotionnel doit être positif ou nul et inférieur au prix normal.";
    }
    // Le statut est toujours "en_stock" ou "rupture_stock" (liste fermée) :
    // aucune validation de quantité n'est nécessaire.
    const skuLength = form.sku.trim().length;
    if (skuLength > 0 && (skuLength < 3 || skuLength > 80)) e.sku = "La référence (SKU) doit contenir entre 3 et 80 caractères.";
    if (form.images.length < 1 || form.images.length > 12) e.images = "Ajoutez entre 1 et 12 images.";
    if (form.volume.trim().length > 40) e.volume = "La contenance ne doit pas dépasser 40 caractères.";
    if (notes.length > 20 || notes.some((n) => n.length > 160)) e.notes = "20 notes maximum, 160 caractères par note.";
    if (!categories.some((c) => c.id === form.categoryId)) e.categoryId = "Choisissez une catégorie valide.";
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true'], [role='alert']")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    onSubmit({
      name: form.name.trim(),
      // Chaîne vide = vider le champ. `undefined` aurait été supprimé par
      // JSON.stringify et l'ancienne valeur serait restée en base ; `null`
      // échouerait sur une colonne NOT NULL.
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      price,
      salePrice: hasSale ? sale : null,
      categoryId: form.categoryId,
      ...(stockChanged ? { stock } : {}),
      sku: form.sku.trim(),
      images: form.images,
      status: form.status,
      isNew: form.isNew,
      isBestSeller: form.isBestSeller,
      volume: form.volume.trim(),
      notes,
    });
  };

  const preview = useMemo(
    () => ({ price: Number(form.price) || 0, salePrice: form.salePrice.trim() !== "" ? Number(form.salePrice) : null }),
    [form.price, form.salePrice],
  );

  return (
    <form
      id={FORM_ID}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid gap-5 xl:grid-cols-[1fr_360px]"
    >
      <div className="space-y-5">
        <AdminCard title="Informations générales" icon="description">
          <div className="grid gap-5">
            <TextInput variant="admin" label="Nom du produit" value={form.name} error={errors.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex. Rose Ambrée" />
            <TextInput variant="admin" label="Description courte" value={form.shortDescription} error={errors.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} hint="Affichée sur la fiche produit, sous le titre." />
            <TextArea variant="admin" label="Description complète" rows={7} value={form.description} error={errors.description} onChange={(e) => set("description", e.target.value)} />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextInput variant="admin" label="Contenance" optional value={form.volume} error={errors.volume} onChange={(e) => set("volume", e.target.value)} placeholder="50 ml" />
              <TextInput variant="admin" label="Notes olfactives" optional value={form.notes} error={errors.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Rose, ambre, vanille" hint="Séparées par des virgules." />
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Médias" subtitle="Image principale et galerie" icon="photo_library">
          <ImageManager images={form.images} onChange={(imgs) => set("images", imgs)} error={errors.images} />
        </AdminCard>

        <AdminCard title="Tarification & stock" icon="payments">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput variant="admin" label="Prix normal (FCFA)" type="number" inputMode="numeric" min={0} value={form.price} error={errors.price} onChange={(e) => set("price", e.target.value)} />
            <TextInput variant="admin" label="Prix promotionnel (FCFA)" type="number" inputMode="numeric" min={0} optional value={form.salePrice} error={errors.salePrice} onChange={(e) => set("salePrice", e.target.value)} />
            <Select
              variant="admin"
              label="Stock"
              value={form.stock}
              error={errors.stock}
              onChange={(value) => set("stock", value)}
              options={[
                { value: "en_stock", label: "En stock" },
                { value: "rupture_stock", label: "Rupture de stock" },
              ]}
            />
            <div className="flex flex-col gap-2">
              <TextInput variant="admin" label="Référence produit (SKU)" value={form.sku} error={errors.sku} onChange={(e) => set("sku", e.target.value)} placeholder="MOL-FEM-004" />
              <button type="button" onClick={generateSku} className="self-start text-xs font-bold text-gold-deep underline-offset-4 hover:underline">Générer une référence</button>
            </div>
          </div>
        </AdminCard>
      </div>

      <div className="space-y-5 xl:sticky xl:top-4 xl:self-start">
        <AdminCard title="Publication" icon="rocket_launch">
          <div role="radiogroup" aria-label="Statut de publication" className="space-y-2.5">
            {(["draft", "published", "archived"] as ProductStatus[]).map((s) => {
              const active = form.status === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set("status", s)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors",
                    active ? "border-gold-deep bg-gold-deep text-ivory" : "border-gold/40 bg-ivory hover:bg-champagne/60",
                  )}
                >
                  <Icon name={statusInfo[s].icon} className="mt-0.5 text-[22px]" filled={active} />
                  <span>
                    <span className="block text-sm font-bold">{PRODUCT_STATUS_LABELS[s]}</span>
                    <span className={cn("text-xs", active ? "text-ivory/80" : "text-brown/60")}>{statusInfo[s].text}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-5 space-y-4 border-t border-gold/25 pt-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Badge « Nouveau »</span>
              <Switch label="Badge Nouveau" checked={form.isNew} onChange={(v) => set("isNew", v)} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Meilleure vente</span>
              <Switch label="Meilleure vente" checked={form.isBestSeller} onChange={(v) => set("isBestSeller", v)} />
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2.5">
            <Button type="submit" shape="pill" size="lg" fullWidth loading={submitting} icon="save">{submitLabel}</Button>
            <Button variant="ghost" shape="pill" fullWidth onClick={onCancel} disabled={submitting}>Annuler</Button>
          </div>
        </AdminCard>

        <AdminCard title="Catégorie" icon="category">
          <Select
            variant="admin"
            label="Catégorie"
            value={form.categoryId}
            error={errors.categoryId}
            onChange={(value) => set("categoryId", value)}
            searchable={categories.length > 6}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
        </AdminCard>

        <AdminCard title="Aperçu boutique" icon="visibility">
          <div className="overflow-hidden rounded-3xl bg-champagne/50 p-4 text-center">
            <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-champagne">
              {form.images[0] ? <img src={form.images[0]} alt="" className="size-full object-cover" /> : (
                <div className="flex size-full items-center justify-center text-gold-deep"><Icon name="image" className="text-[40px]" /></div>
              )}
            </div>
            <p className="mt-4 font-serif text-2xl text-brown">{form.name || "Nom du produit"}</p>
            <div className="mt-1"><PriceTag product={preview} /></div>
          </div>
        </AdminCard>
      </div>
    </form>
  );
}
