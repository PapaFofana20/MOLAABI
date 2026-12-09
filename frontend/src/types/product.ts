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

export type ProductInput = Omit<Product, "id" | "slug" | "createdAt" | "updatedAt">;

export type ProductSort = "newest" | "price-asc" | "price-desc";
export type ProductCollection = "all" | "new" | "bestsellers" | "promo";
