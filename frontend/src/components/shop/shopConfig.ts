import type { ProductCollection, ProductSort } from "@/types/product";

export interface PriceRange {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

export const PRICE_RANGES: PriceRange[] = [
  { id: "all", label: "Tous les prix" },
  { id: "lt30", label: "Moins de 30 000 FCFA", max: 30000 },
  { id: "30-60", label: "30 000 – 60 000 FCFA", min: 30000, max: 60000 },
  { id: "60-90", label: "60 000 – 90 000 FCFA", min: 60000, max: 90000 },
  { id: "gt90", label: "Plus de 90 000 FCFA", min: 90000 },
];

export const SORT_OPTIONS: { id: ProductSort; label: string }[] = [
  { id: "newest", label: "Nouveautés" },
  { id: "price-asc", label: "Prix croissant" },
  { id: "price-desc", label: "Prix décroissant" },
];

export const COLLECTION_OPTIONS: { id: ProductCollection; label: string }[] = [
  { id: "all", label: "Toute la boutique" },
  { id: "new", label: "Nouveautés" },
  { id: "bestsellers", label: "Meilleures ventes" },
  { id: "promo", label: "Offres spéciales" },
];
