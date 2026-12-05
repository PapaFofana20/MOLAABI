import { useCallback, useEffect, useMemo, useState } from "react";
import { productSelectors, productService } from "@/services/productService";
import type { Category, Product } from "@/types/product";
import { useStore } from "./useStore";

/** Simule un temps de chargement réseau (états de chargement / squelettes). */
export function useSimulatedLoading(ms = 450): boolean {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

export function useCategories(): Category[] {
  return useStore(productService.categoryStore);
}

export function useProducts() {
  const products = useStore(productService.store);
  const categories = useStore(productService.categoryStore);
  const published = useMemo(() => productSelectors.published(products), [products]);

  useEffect(() => {
    productService.loadCategories();
  }, []);

  const getById = useCallback((id: string): Product | undefined => productSelectors.byId(products, id), [products]);
  const getBySlug = useCallback((slug: string): Product | undefined => productSelectors.bySlug(products, slug), [products]);

  return {
    products,
    published,
    categories,
    getById,
    getBySlug,
    getRelated: (product: Product, limit?: number) => productSelectors.related(products, product, limit),
    create: productService.create,
    update: productService.update,
    remove: productService.remove,
    duplicate: productService.duplicate,
    setStatus: productService.setStatus,
    setStock: productService.setStock,
  };
}
