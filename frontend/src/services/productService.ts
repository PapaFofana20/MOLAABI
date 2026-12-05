import { seedCategories } from "@/data/categories";
import { seedProducts } from "@/data/products";
import type { Category, Product, ProductCollection, ProductInput, ProductSort, ProductStatus } from "@/types/product";
import { STORAGE_KEYS } from "@/utils/constants";
import { slugify, uid, wait } from "@/utils/helpers";
import { createPersistedStore } from "./storage";
import { authService } from "./authService";

const store = createPersistedStore<Product[]>(STORAGE_KEYS.products, () => seedProducts);

const API_BASE = import.meta.env.VITE_API_URL || "";

const nowIso = () => new Date().toISOString();

function authHeaders(): Record<string, string> {
  const session = authService.store.get();
  const token = session?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function uniqueSlug(name: string, ignoreId?: string): string {
  const base = slugify(name) || "produit";
  const taken = new Set(store.get().filter((p) => p.id !== ignoreId).map((p) => p.slug));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

/** Charge les produits et catégories depuis l'API backend (Supabase) et les met dans le store local.
 * Vide d'abord le stockage local pour que l'API soit la source de vérité unique
 * (synchronisation identique sur mobile, tablette et ordinateur).
 */
export async function loadProducts(): Promise<void> {
  store.set(() => []);
  categoryStore.set(() => []);

  try {
    const [pRes, cRes] = await Promise.all([
      fetch(`${API_BASE}/api/products`, { headers: authHeaders() }),
      fetch(`${API_BASE}/api/categories`, { headers: authHeaders() }),
    ]);
    if (pRes.ok) {
      const products = await pRes.json();
      if (Array.isArray(products)) store.set(() => products);
    }
    if (cRes.ok) {
      const categories = await cRes.json();
      if (Array.isArray(categories)) categoryStore.set(() => categories);
    }
  } catch {
    // API indisponible : les stores restent vides jusqu'à prochaine tentative
  }
}

const patchProduct = (id: string, patch: Partial<Product>) =>
  store.set((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: nowIso() } : p)));

export const effectivePrice = (p: Pick<Product, "price" | "salePrice">): number =>
  p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;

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
      collection?: ProductCollection;
      min?: number;
      max?: number;
      sort?: ProductSort;
    },
  ) => {
    const q = (opts.query ?? "").trim().toLowerCase();
    const list = products.filter((p) => {
      if (opts.categoryId && opts.categoryId !== "all" && p.categoryId !== opts.categoryId) return false;
      if (opts.collection === "new" && !p.isNew) return false;
      if (opts.collection === "bestsellers" && !p.isBestSeller) return false;
      if (opts.collection === "promo" && !isOnSale(p)) return false;
      const price = effectivePrice(p);
      if (opts.min !== undefined && price < opts.min) return false;
      if (opts.max !== undefined && price > opts.max) return false;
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

export const categoryStore = createPersistedStore<Category[]>(STORAGE_KEYS.categories, () => seedCategories);

export const productService = {
  store,
  categoryStore,
  categories: seedCategories as Category[],
  loadProducts,
  loadCategories: loadProducts,

  async createCategory(input: { name: string; tagline?: string; description?: string }): Promise<Category> {
    await wait(250);
    const id = slugify(input.name) || uid("cat");
    const category: Category = {
      id,
      name: input.name.trim(),
      tagline: input.tagline?.trim() || "Collection",
      description: input.description?.trim() || "",
      image: seedCategories[0].image,
    };

    try {
      await fetch(`${API_BASE}/api/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          name: category.name,
          slug: category.id,
          tagline: category.tagline,
          description: category.description,
          image: category.image,
        }),
      });
    } catch {
      // API indisponible : on garde le store local uniquement
    }

    categoryStore.set((prev) => {
      if (prev.some((c) => c.id === id)) return prev;
      return [...prev, category];
    });
    return category;
  },

  async deleteCategory(id: string): Promise<void> {
    await wait(200);

    try {
      await fetch(`${API_BASE}/api/categories/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
    } catch {
      // API indisponible : on garde le store local uniquement
    }

    categoryStore.set((prev) => prev.filter((c) => c.id !== id));
  },

  async create(input: ProductInput): Promise<Product> {
    await wait(450);
    const product: Product = {
      ...input,
      id: uid("prd"),
      slug: uniqueSlug(input.name),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    store.set((prev) => [product, ...prev]);

    try {
      await fetch(`${API_BASE}/api/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          name: product.name,
          slug: product.slug,
          shortDescription: product.shortDescription,
          description: product.description,
          price: product.price,
          salePrice: product.salePrice || null,
          categoryId: product.categoryId,
          stock: product.stock,
          sku: product.sku,
          images: product.images,
          status: product.status,
          isNew: product.isNew || false,
          isBestSeller: product.isBestSeller || false,
          volume: product.volume || null,
          notes: product.notes || [],
        }),
      });
    } catch {
      // API indisponible : on garde le store local uniquement
    }

    return product;
  },

  async update(id: string, patch: Partial<ProductInput>): Promise<void> {
    await wait(450);
    const extra: Partial<Product> = patch.name ? { slug: uniqueSlug(patch.name, id) } : {};
    patchProduct(id, { ...patch, ...extra });

    try {
      await fetch(`${API_BASE}/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(patch),
      });
    } catch {
      // API indisponible
    }
  },

  async remove(id: string): Promise<void> {
    await wait(250);

    try {
      await fetch(`${API_BASE}/api/products/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
    } catch {
      // API indisponible
    }

    store.set((prev) => prev.filter((p) => p.id !== id));
  },

  async duplicate(id: string): Promise<Product | undefined> {
    await wait(300);
    const source = store.get().find((p) => p.id === id);
    if (!source) return undefined;
    const name = `${source.name} (copie)`;
    const copy: Product = {
      ...source,
      id: uid("prd"),
      name,
      slug: uniqueSlug(name),
      sku: `${source.sku}-COPIE`,
      status: "draft",
      isNew: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    store.set((prev) => [copy, ...prev]);

    try {
      await fetch(`${API_BASE}/api/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          name: copy.name,
          slug: copy.slug,
          shortDescription: copy.shortDescription,
          description: copy.description,
          price: copy.price,
          salePrice: copy.salePrice || null,
          categoryId: copy.categoryId,
          stock: copy.stock,
          sku: copy.sku,
          images: copy.images,
          status: copy.status,
          isNew: copy.isNew || false,
          isBestSeller: copy.isBestSeller || false,
          volume: copy.volume || null,
          notes: copy.notes || [],
        }),
      });
    } catch {
      // API indisponible : on garde le store local uniquement
    }

    return copy;
  },

  async setStatus(id: string, status: ProductStatus): Promise<void> {
    await wait(200);
    patchProduct(id, { status });

    try {
      await fetch(`${API_BASE}/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ status }),
      });
    } catch {
      // API indisponible
    }
  },

  async setStock(id: string, stock: number): Promise<void> {
    await wait(150);
    patchProduct(id, { stock: Math.max(0, Math.floor(stock)) });

    try {
      await fetch(`${API_BASE}/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ stock: Math.max(0, Math.floor(stock)) }),
      });
    } catch {
      // API indisponible
    }
  },

  /** Ajustement synchrone utilisé par le tunnel de commande. */
  applyStockDelta(id: string, delta: number): void {
    const product = store.get().find((p) => p.id === id);
    if (product) patchProduct(id, { stock: Math.max(0, product.stock + delta) });
  },
};
