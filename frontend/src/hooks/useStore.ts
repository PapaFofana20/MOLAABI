import { useSyncExternalStore } from "react";
import type { PersistedStore } from "@/services/storage";

/** Lit un store persistant et re-rend le composant à chaque modification (état partagé). */
export function useStore<T>(store: PersistedStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
