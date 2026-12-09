import type { ProductCollection, ProductSort } from "@/types/product";

export interface PriceRange {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

/**
 * Tranches de prix de la boutique, de 10 000 à 30 000 FCFA.
 *
 * Les bornes sont contiguës et sans recouvrement : le filtrage applique
 * `price >= min` et `price < max`, donc une valeur égale à `max` bascule
 * sur la tranche suivante. Aucun prix ne doit se retrouver hors de toute
 * tranche.
 */
export const PRICE_RANGES: PriceRange[] = [
  { id: "all", label: "Tous les prix" },
  { id: "lt10", label: "Moins de 10 000 FCFA", max: 10000 },
  { id: "10-20", label: "10 000 – 20 000 FCFA", min: 10000, max: 20000 },
  { id: "20-30", label: "20 000 – 30 000 FCFA", min: 20000, max: 30000 },
  { id: "gt30", label: "Plus de 30 000 FCFA", min: 30000 },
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
