import { useCallback, useMemo } from "react";
import { effectivePrice } from "@/services/productService";
import { createPersistedStore } from "@/services/storage";
import type { Product } from "@/types/product";
import { MAX_ORDER_QUANTITY, STORAGE_KEYS } from "@/utils/constants";
import { useProducts } from "./useProducts";
import { useSettings } from "./useSettings";
import { useStore } from "./useStore";

interface StoredItem {
  productId: string;
  quantity: number;
}

/** Lecture durcie : identifiants valides et quantités entières positives uniquement. */
const cartStore = createPersistedStore<StoredItem[]>(
  STORAGE_KEYS.cart,
  () => [],
  (raw) => {
    if (!Array.isArray(raw)) return null;
    const seen = new Set<string>();
    const items: StoredItem[] = [];
    for (const entry of raw) {
      if (!entry || typeof entry !== "object") continue;
      const row = entry as Record<string, unknown>;
      const productId = typeof row.productId === "string" ? row.productId : "";
      const quantity = Number(row.quantity);
      if (!productId || !Number.isInteger(quantity) || quantity < 1 || seen.has(productId)) continue;
      seen.add(productId);
      items.push({ productId, quantity });
    }
    return items;
  },
);

export interface CartLine {
  product: Product;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export type AddResult = "added" | "limit" | "unavailable";

const validQuantity = (value: unknown): number | null => {
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity >= 1 ? quantity : null;
};

export function useCart() {
  const items = useStore(cartStore);
  const { products } = useProducts();
  const { settings } = useSettings();

  const lines = useMemo<CartLine[]>(
    () =>
      items.flatMap((item) => {
        const product = products.find((p) => p.id === item.productId);
        // Un produit inconnu, dépublié ou épuisé disparaît automatiquement du panier.
        if (!product || product.status !== "published" || product.stock <= 0) return [];
        const requested = validQuantity(item.quantity);
        if (requested === null) return [];
        const quantity = Math.min(requested, product.stock, MAX_ORDER_QUANTITY);
        const unitPrice = effectivePrice(product);
        return [{ product, quantity, unitPrice, lineTotal: unitPrice * quantity }];
      }),
    [items, products],
  );

  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  // Aucun frais de livraison n'est calculé ici : le tarif dépend de la ZONE
  // choisie au moment de la commande (1 000 à 5 000 FCFA), pas d'un montant
  // fixe. Afficher `settings.deliveryFee` ici faisait changer le total entre
  // le panier et le tunnel de commande.
  const remainingForFreeShipping = Math.max(0, settings.freeDeliveryThreshold - subtotal);

  const addItem = useCallback(
    (product: Product, quantity = 1): AddResult => {
      if (product.status !== "published" || product.stock <= 0) return "unavailable";
      const requested = validQuantity(quantity);
      if (requested === null) return "unavailable";
      const current = cartStore.get().find((i) => i.productId === product.id)?.quantity ?? 0;
      const next = Math.min(product.stock, current + requested, MAX_ORDER_QUANTITY);
      cartStore.set((prev) =>
        prev.some((i) => i.productId === product.id)
          ? prev.map((i) => (i.productId === product.id ? { ...i, quantity: next } : i))
          : [...prev, { productId: product.id, quantity: next }],
      );
      return current + requested > product.stock ? "limit" : "added";
    },
    [],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      const requested = validQuantity(quantity);
      const product = products.find((p) => p.id === productId);
      // Quantité invalide ou produit inconnu/épuisé : la ligne est retirée.
      if (requested === null || !product || product.stock <= 0) {
        cartStore.set((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      const next = Math.min(requested, product.stock, MAX_ORDER_QUANTITY);
      cartStore.set((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, quantity: next } : i)),
      );
    },
    [products],
  );

  const removeItem = useCallback((productId: string) => {
    cartStore.set((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => cartStore.set([]), []);

  return {
    lines,
    count,
    subtotal,
    remainingForFreeShipping,
    freeThreshold: settings.freeDeliveryThreshold,
    addItem,
    setQuantity,
    removeItem,
    clear,
  };
}
