export type ProductStatus = "draft" | "published" | "archived";

export type StockStatus = "en_stock" | "rupture_stock";

export interface Category {
  id: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  /** Prix normal en FCFA */
  price: number;
  /** Prix promotionnel en FCFA (optionnel) */
  salePrice?: number | null;
  categoryId: string;
  stock: number;
  sku: string;
  /** Le premier élément est l'image principale, les suivants forment la galerie. */
  images: string[];
  status: ProductStatus;
  isNew: boolean;
  isBestSeller: boolean;
  volume?: string;
  notes?: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Entrée de création/modification d'un produit.
 * Les textes facultatifs acceptent `null`, qui signifie explicitement
 * « vider ce champ ». Les envoyer en `undefined` les faisait disparaître de la
 * requête (JSON.stringify) et la valeur précédente restait en base.
 */
export type ProductInput = Omit<
  Product,
  | "id"
  | "slug"
  | "createdAt"
  | "updatedAt"
  | "shortDescription"
  | "description"
  | "sku"
  | "notes"
  | "volume"
  | "stock"
> & {
  shortDescription?: string | null;
  description?: string | null;
  sku?: string | null;
  notes?: string[] | null;
  volume?: string | null;
  /** Omis lorsqu'il n'a pas changé : évite d'écraser un stock déjà décrémenté. */
  stock?: number;
};

export type ProductSort = "newest" | "price-asc" | "price-desc";
export type ProductCollection = "all" | "new" | "bestsellers" | "promo";
