import { useCallback, useEffect, useMemo } from "react";
import { productLoad } from "@/services/loadingState";
import { productSelectors, productService } from "@/services/productService";
import type { Category, Product } from "@/types/product";
import { useStore } from "./useStore";

export function useCategories(): Category[] {
  return useStore(productService.categoryStore);
}

export function useProducts() {
  const products = useStore(productService.store);
  const categories = useStore(productService.categoryStore);
  const load = useStore(productLoad);
  const published = useMemo(() => productSelectors.published(products), [products]);

  useEffect(() => {
    void productService.loadProducts();
  }, []);

  const getById = useCallback((id: string): Product | undefined => productSelectors.byId(products, id), [products]);
  const getBySlug = useCallback((slug: string): Product | undefined => productSelectors.bySlug(products, slug), [products]);

  return {
    products,
    published,
    categories,
    // Après une erreur, `loaded` reste faux : sans exclure le cas d'erreur,
    // la page restait en squelette de chargement indéfiniment.
    loading: load.loading || (!load.loaded && !load.error),
    error: load.error,
    reload: productService.reloadProducts,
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
