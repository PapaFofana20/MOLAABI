import { useSearchParams } from "react-router-dom";
import { COLLECTION_OPTIONS, PRICE_RANGES, SORT_OPTIONS } from "@/components/shop/shopConfig";
import type { ProductCollection, ProductSort } from "@/types/product";

export interface ShopFilterState {
  query: string;
  category: string;
  collection: ProductCollection;
  sort: ProductSort;
  price: string;
}

/** Les filtres vivent dans l'URL : liens partageables et navigation arrière fonctionnelle. */
export function useShopFilters() {
  const [params, setParams] = useSearchParams();

  const rawSort = params.get("tri");
  const rawCollection = params.get("collection");
  const rawPrice = params.get("prix");

  const state: ShopFilterState = {
    query: params.get("q") ?? "",
    category: params.get("categorie") ?? "all",
    collection: COLLECTION_OPTIONS.some((c) => c.id === rawCollection) ? (rawCollection as ProductCollection) : "all",
    sort: SORT_OPTIONS.some((s) => s.id === rawSort) ? (rawSort as ProductSort) : "newest",
    price: PRICE_RANGES.some((r) => r.id === rawPrice) ? (rawPrice as string) : "all",
  };

  const setFilter = (patch: Partial<Record<"q" | "categorie" | "collection" | "tri" | "prix", string>>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (!value || value === "all" || (key === "tri" && value === "newest")) next.delete(key);
      else next.set(key, value);
    });
    setParams(next, { replace: true });
  };

  const reset = () => setParams({}, { replace: true });

  const activeCount =
    Number(state.category !== "all") + Number(state.collection !== "all") + Number(state.price !== "all") + Number(!!state.query);

  return { state, setFilter, reset, activeCount };
}
