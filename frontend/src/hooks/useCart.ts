import { useCallback, useMemo } from "react";
import { effectivePrice } from "@/services/productService";
import { createPersistedStore } from "@/services/storage";
import type { Product } from "@/types/product";
import { STORAGE_KEYS } from "@/utils/constants";
import { useProducts } from "./useProducts";
import { useSettings } from "./useSettings";
import { useStore } from "./useStore";

interface StoredItem {
  productId: string;
  quantity: number;
}

const cartStore = createPersistedStore<StoredItem[]>(STORAGE_KEYS.cart, () => []);

export interface CartLine {
  product: Product;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export type AddResult = "added" | "limit" | "unavailable";

export function useCart() {
  const items = useStore(cartStore);
  const { products } = useProducts();
  const { settings } = useSettings();

  const lines = useMemo<CartLine[]>(
    () =>
      items.flatMap((item) => {
        const product = products.find((p) => p.id === item.productId);
        // Un produit dépublié ou épuisé disparaît automatiquement du panier
        if (!product || product.status !== "published" || product.stock <= 0) return [];
        const quantity = Math.min(item.quantity, product.stock);
        const unitPrice = effectivePrice(product);
        return [{ product, quantity, unitPrice, lineTotal: unitPrice * quantity }];
      }),
    [items, products],
  );

  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const shipping = lines.length === 0 || subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
  const total = subtotal + shipping;
  const remainingForFreeShipping = Math.max(0, settings.freeDeliveryThreshold - subtotal);

  const addItem = useCallback(
    (product: Product, quantity = 1): AddResult => {
      if (product.status !== "published" || product.stock <= 0) return "unavailable";
      const current = cartStore.get().find((i) => i.productId === product.id)?.quantity ?? 0;
      const next = Math.min(product.stock, current + quantity);
      cartStore.set((prev) =>
        prev.some((i) => i.productId === product.id)
          ? prev.map((i) => (i.productId === product.id ? { ...i, quantity: next } : i))
          : [...prev, { productId: product.id, quantity: next }],
      );
      return current + quantity > product.stock ? "limit" : "added";
    },
    [],
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    cartStore.set((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    cartStore.set((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => cartStore.set([]), []);

  return {
    lines,
    count,
    subtotal,
    shipping,
    total,
    remainingForFreeShipping,
    freeThreshold: settings.freeDeliveryThreshold,
    addItem,
    setQuantity,
    removeItem,
    clear,
  };
}
