import { seedCategories } from "@/data/categories";
import type { Category, Product, ProductCollection, ProductInput, ProductSort, ProductStatus } from "@/types/product";
import { STORAGE_KEYS } from "@/utils/constants";
import { slugify, uid } from "@/utils/helpers";
import { ApiError, apiJson, apiJsonAll } from "./api";
import { type LoadState, productLoad } from "./loadingState";
import { type PersistedStore, createPersistedStore } from "./storage";

const store = createPersistedStore<Product[]>(STORAGE_KEYS.products, () => []);
const nowIso = () => new Date().toISOString();

/** État de chargement admin, séparé de productLoad pour ne pas perturber la boutique. */
function createAdminLoadStore(): PersistedStore<LoadState> {
  const initial: LoadState = { loading: false, loaded: false, error: null };
  let state: LoadState = { ...initial };
  const listeners = new Set<() => void>();
  const set = (next: LoadState | ((prev: LoadState) => LoadState)) => {
    state = typeof next === "function" ? next(state) : next;
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => state,
    set,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset: () => set({ ...initial }),
  };
}

export const adminLoad = createAdminLoadStore();

const numberOr = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const stringOr = (value: unknown, fallback = ""): string => (typeof value === "string" ? value : fallback);
const arrayOr = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

/** Fusionne par identifiant : les données déjà présentes (ex. brouillons) ne sont pas écrasées à tort. */
function mergeById<T extends { id: string }>(previous: T[], incoming: T[]): T[] {
  const byId = new Map(previous.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()];
}

/**
 * Réconcilie la liste publique avec le cache local.
 *
 * `/api/products` ne renvoie que les produits publiés : il ne doit pas effacer
 * les brouillons et archivés que l'administration a chargés. En revanche, un
 * produit auparavant publié et absent de cette réponse a été supprimé ou
 * dépublié côté serveur : il doit disparaître du cache (sinon un produit
 * supprimé continuait de s'afficher dans la boutique).
 */
function reconcilePublished(previous: Product[], incoming: Product[]): Product[] {
  const publishedIds = new Set(incoming.map((p) => p.id));
  const kept = previous.filter((p) => p.status !== "published" || publishedIds.has(p.id));
  return mergeById(kept, incoming);
}

/** Normalise une ligne API, même partielle ou mal typée, en Product valide. */
export function normalizeProduct(raw: unknown): Product | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = stringOr(row.id);
  const name = stringOr(row.name);
  if (!id || !name) return null;
  const status: ProductStatus = ["draft", "published", "archived"].includes(stringOr(row.status))
    ? (row.status as ProductStatus)
    : "draft";
  const price = Math.max(0, numberOr(row.price));
  const rawSalePrice = row.salePrice == null ? null : numberOr(row.salePrice);
  // 0 est un prix promotionnel valide (article offert), pas l'absence de remise.
  const salePrice = rawSalePrice !== null && rawSalePrice >= 0 && rawSalePrice < price ? rawSalePrice : null;
  return {
    id,
    slug: stringOr(row.slug, slugify(name) || id),
    name,
    shortDescription: stringOr(row.shortDescription),
    description: stringOr(row.description),
    price,
    salePrice,
    categoryId: stringOr(row.categoryId),
    stock: Math.max(0, Math.floor(numberOr(row.stock))),
    sku: stringOr(row.sku, id),
    images: arrayOr(row.images),
    status,
    isNew: row.isNew === true,
    isBestSeller: row.isBestSeller === true,
    volume: row.volume == null ? undefined : stringOr(row.volume),
    notes: arrayOr(row.notes),
    createdAt: stringOr(row.createdAt, nowIso()),
    updatedAt: stringOr(row.updatedAt, nowIso()),
  };
}

export function normalizeCategory(raw: unknown): Category | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const id = stringOr(row.id);
  if (!id) return null;
  return {
    id,
    name: stringOr(row.name, id),
    tagline: stringOr(row.tagline),
    description: stringOr(row.description),
    image: stringOr(row.image),
  };
}

export const categoryStore = createPersistedStore<Category[]>(STORAGE_KEYS.categories, () =>
  // Aucune catégorie fictive en production : mieux vaut une liste vide qu'un
  // catalogue de démonstration avec des identifiants absents de la base.
  import.meta.env.DEV ? seedCategories : [],
);

let loadPromise: Promise<void> | null = null;

/** Charge une seule fois les données publiques (publiées uniquement). Ne vide jamais le store existant. */
export function loadProducts(force = false): Promise<void> {
  if (!force && productLoad.get().loaded) return Promise.resolve();
  if (!force && loadPromise) return loadPromise;

  productLoad.set({ loading: true, loaded: false, error: null });
  loadPromise = (async () => {
    try {
      const [products, categories] = await Promise.all([
        // `apiJsonAll` parcourt toutes les pages : un appel unique était
        // silencieusement plafonné à 50 produits publiés côté backend.
        apiJsonAll<unknown>("/api/products", { auth: false }),
        apiJson<unknown[]>("/api/categories", { auth: false }),
      ]);
      if (Array.isArray(products)) {
        const normalized = products.map(normalizeProduct).filter((p): p is Product => p !== null);
        store.set((prev) => reconcilePublished(prev, normalized));
      }
      if (Array.isArray(categories)) {
        const normalized = categories.map(normalizeCategory).filter((c): c is Category => c !== null);
        // Les catégories de démonstration ne doivent pas cohabiter avec celles
        // de la base : on remplace intégralement ce jeu de données.
        categoryStore.set(normalized.length ? normalized : import.meta.env.DEV ? seedCategories : []);
      }
      productLoad.set({ loading: false, loaded: true, error: null });
    } catch (error) {
      productLoad.set({
        loading: false,
        loaded: false,
        error: error instanceof Error ? error.message : "Impossible de charger la boutique",
      });
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

export const reloadProducts = () => loadProducts(true);

let adminLoadPromise: Promise<void> | null = null;

/** Charge tous les statuts pour l'administration et fusionne sans écraser les brouillons locaux. */
export function loadAdminProducts(force = false): Promise<void> {
  if (!force && adminLoad.get().loaded) return Promise.resolve();
  if (!force && adminLoadPromise) return adminLoadPromise;

  adminLoad.set({ loading: true, loaded: false, error: null });
  adminLoadPromise = (async () => {
    try {
      const [products, categories] = await Promise.all([
        apiJsonAll<unknown>("/api/admin/products", { auth: true }),
        apiJson<unknown[]>("/api/categories", { auth: false }),
      ]);
      if (Array.isArray(products)) {
        const normalized = products.map(normalizeProduct).filter((p): p is Product => p !== null);
        // Même logique que loadProducts : la liste admin fait foi.
        store.set(normalized);
      }
      if (Array.isArray(categories)) {
        const normalized = categories.map(normalizeCategory).filter((c): c is Category => c !== null);
        // Les catégories de démonstration ne doivent pas cohabiter avec celles
        // de la base : on remplace intégralement ce jeu de données.
        categoryStore.set(normalized.length ? normalized : import.meta.env.DEV ? seedCategories : []);
      }
      adminLoad.set({ loading: false, loaded: true, error: null });
    } catch (error) {
      adminLoad.set({
        loading: false,
        loaded: false,
        error: error instanceof Error ? error.message : "Impossible de charger les produits",
      });
    } finally {
      adminLoadPromise = null;
    }
  })();
  return adminLoadPromise;
}

export const reloadAdminProducts = () => loadAdminProducts(true);

export const effectivePrice = (p: Pick<Product, "price" | "salePrice">): number =>
  p.salePrice != null && p.salePrice >= 0 && p.salePrice < p.price ? p.salePrice : p.price;

export const isOnSale = (p: Pick<Product, "price" | "salePrice">): boolean => effectivePrice(p) < p.price;

export const productSelectors = {
  published: (products: Product[]) => products.filter((p) => p.status === "published"),
  byId: (products: Product[], id: string) => products.find((p) => p.id === id),
  bySlug: (products: Product[], slug: string) => products.find((p) => p.slug === slug),
  related: (products: Product[], product: Product, limit = 4) =>
    products
      .filter((p) => p.status === "published" && p.id !== product.id)
      .sort((a, b) => Number(b.categoryId === product.categoryId) - Number(a.categoryId === product.categoryId))
      .slice(0, limit),
  filter: (
    products: Product[],
    opts: {
      query?: string;
      categoryId?: string;
      /** Filtre multiple : utilisé par les pages de collection (catégorie + sous-catégories). */
      categoryIds?: string[];
      collection?: ProductCollection;
      min?: number;
      max?: number;
      sort?: ProductSort;
    },
  ) => {
    const q = (opts.query ?? "").trim().toLowerCase();
    const categoryFilter =
      opts.categoryIds?.length
        ? opts.categoryIds
        : opts.categoryId && opts.categoryId !== "all"
          ? [opts.categoryId]
          : null;
    const list = products.filter((p) => {
      if (categoryFilter && !categoryFilter.includes(p.categoryId)) return false;
      if (opts.collection === "new" && !p.isNew) return false;
      if (opts.collection === "bestsellers" && !p.isBestSeller) return false;
      if (opts.collection === "promo" && !isOnSale(p)) return false;
      const price = effectivePrice(p);
      if (opts.min !== undefined && price < opts.min) return false;
      if (opts.max !== undefined && price >= opts.max) return false;
      if (q) {
        const hay = `${p.name} ${p.shortDescription} ${(p.notes ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const sort = opts.sort ?? "newest";
    return list.sort((a, b) => {
      if (sort === "price-asc") return effectivePrice(a) - effectivePrice(b);
      if (sort === "price-desc") return effectivePrice(b) - effectivePrice(a);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  },
};

export const productService = {
  store,
  categoryStore,
  loadProducts,
  reloadProducts,
  loadAdminProducts,
  reloadAdminProducts,
  loadCategories: loadProducts,

  async createCategory(input: { name: string; tagline?: string; description?: string }): Promise<Category> {
    const slug = slugify(input.name) || uid("cat");
    const created = await apiJson<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify({
        name: input.name.trim(),
        slug,
        tagline: input.tagline?.trim() || "Collection",
        description: input.description?.trim() || undefined,
        // image omitted : le serveur attribue une valeur par défaut
      }),
    });
    const category = normalizeCategory(created);
    if (category) categoryStore.set((prev) => (prev.some((c) => c.id === category.id) ? prev : [...prev, category]));
    return category ?? { id: slug, name: input.name, tagline: "", description: "", image: "" };
  },

  async deleteCategory(id: string): Promise<void> {
    await apiJson<void>(`/api/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
    categoryStore.set((prev) => prev.filter((c) => c.id !== id));
  },

  async create(input: ProductInput): Promise<Product> {
    const created = await apiJson<unknown>("/api/products", {
      method: "POST",
      body: JSON.stringify({
        ...input,
        // Le backend exige un slug ; il le régénère de toute façon s'il manque.
        slug: slugify(input.name) || uid("prod"),
        salePrice: input.salePrice == null ? null : input.salePrice,
        notes: input.notes ?? [],
        // Chaîne vide plutôt que null : robuste à une colonne NOT NULL.
        volume: input.volume ?? "",
      }),
    });
    const product = normalizeProduct(created);
    if (!product) throw new ApiError("Réponse produit invalide", 500);
    store.set((prev) => [product, ...prev.filter((p) => p.id !== product.id)]);
    return product;
  },

  async update(id: string, patch: Partial<ProductInput>): Promise<void> {
    const updated = await apiJson<unknown>(`/api/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
    const product = normalizeProduct(updated);
    if (product) store.set((prev) => prev.map((p) => (p.id === id ? product : p)));
  },

  async remove(id: string): Promise<void> {
    await apiJson<void>(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
    store.set((prev) => prev.filter((p) => p.id !== id));
  },

  /**
   * Récupère une fiche par id ou slug, tous statuts (admin uniquement).
   * Utilisé pour prévisualiser un brouillon dans un nouvel onglet, où le
   * catalogue public ne contient que les produits publiés.
   */
  async fetchAdmin(idOrSlug: string): Promise<Product | null> {
    try {
      const raw = await apiJson<unknown>(`/api/admin/products/${encodeURIComponent(idOrSlug)}`, { auth: true });
      const product = normalizeProduct(raw);
      if (product) store.set((prev) => [product, ...prev.filter((p) => p.id !== product.id)]);
      return product;
    } catch {
      // 404/403/réseau : la page affiche simplement « produit indisponible ».
      return null;
    }
  },

  async duplicate(id: string): Promise<Product | undefined> {
    const source = store.get().find((p) => p.id === id);
    if (!source) return undefined;
    const name = `${source.name} (copie)`;
    // `productService.create` plutôt que `this.create` : la méthode est aussi
    // exposée détachée par le hook useProducts(), où `this` serait undefined.
    return productService.create({
      name,
      shortDescription: source.shortDescription,
      description: source.description,
      price: source.price,
      salePrice: source.salePrice,
      categoryId: source.categoryId,
      stock: source.stock,
      sku: `${source.sku}-COPIE`,
      images: source.images,
      status: "draft",
      isNew: false,
      isBestSeller: false,
      volume: source.volume,
      notes: source.notes,
    });
  },

  async setStatus(id: string, status: ProductStatus): Promise<void> {
    await this.update(id, { status });
  },

  async setStock(id: string, stock: number): Promise<void> {
    await this.update(id, { stock: Math.max(0, Math.floor(stock)) });
  },
};
