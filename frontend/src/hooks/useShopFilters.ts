import { useSearchParams } from "react-router-dom";
import { COLLECTION_OPTIONS, PRICE_RANGES, SORT_OPTIONS } from "@/components/shop/shopConfig";
import { categoryStore } from "@/services/productService";
import type { ProductCollection, ProductSort } from "@/types/product";
import { useStore } from "./useStore";

export interface ShopFilterState {
  query: string;
  /** Identifiant unique sélectionné, ou "all" (null pour un filtre multiple). */
  category: string;
  /** Identifiants filtrés : une collection peut en regrouper plusieurs. */
  categoryIds: string[];
  collection: ProductCollection;
  sort: ProductSort;
  price: string;
}

/** Les filtres vivent dans l'URL : liens partageables et navigation arrière fonctionnelle. */
export function useShopFilters() {
  const [params, setParams] = useSearchParams();
  const categories = useStore(categoryStore);

  const rawSort = params.get("tri");
  const rawCollection = params.get("collection");
  const rawPrice = params.get("prix");
  const knownCategories = new Set(categories.map((c) => c.id));
  // `?categorie=id1,id2` (ou plusieurs paramètres) permet à une page de
  // collection de filtrer sur sa catégorie et ses sous-catégories d'un coup.
  const categoryIds = Array.from(
    new Set(
      params
        .getAll("categorie")
        .flatMap((value) => value.split(","))
        .filter((id) => knownCategories.has(id)),
    ),
  );

  const state: ShopFilterState = {
    query: params.get("q") ?? "",
    category: categoryIds.length === 1 ? categoryIds[0] : "all",
    categoryIds,
    collection: COLLECTION_OPTIONS.some((c) => c.id === rawCollection) ? (rawCollection as ProductCollection) : "all",
    sort: SORT_OPTIONS.some((s) => s.id === rawSort) ? (rawSort as ProductSort) : "newest",
    price: PRICE_RANGES.some((r) => r.id === rawPrice) ? (rawPrice as string) : "all",
  };

  const setFilter = (patch: Partial<Record<"q" | "categorie" | "collection" | "tri" | "prix", string>>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      // « all » est une sentinelle pour les filtres, jamais pour la recherche
      // libre : taper « all » ne doit pas effacer la saisie.
      const isSentinel = key !== "q" && value === "all";
      if (!value || isSentinel || (key === "tri" && value === "newest")) next.delete(key);
      else next.set(key, value);
    });
    // La saisie texte ne doit pas polluer l'historique ; les autres filtres le doivent.
    const isTyping = Object.keys(patch).length === 1 && patch.q !== undefined;
    setParams(next, { replace: isTyping });
  };

  const reset = () => setParams({}, { replace: false });

  const activeCount =
    Number(state.categoryIds.length > 0) + Number(state.collection !== "all") + Number(state.price !== "all") + Number(!!state.query);

  return { state, setFilter, reset, activeCount };
}
