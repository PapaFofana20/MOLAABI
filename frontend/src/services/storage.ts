/**
 * Mini-store persistant (localStorage) avec abonnements.
 * Il joue le rôle de « base de données de démonstration » : remplacer
 * l'implémentation des services par des appels API / Supabase suffira
 * à brancher un vrai backend sans toucher aux composants.
 */
export interface PersistedStore<T> {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
  reset: () => void;
}

export function createPersistedStore<T>(key: string, seed: () => T): PersistedStore<T> {
  const listeners = new Set<() => void>();

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      /* stockage indisponible ou corrompu : on repart des données initiales */
    }
    return seed();
  };

  let state: T = read();

  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* quota dépassé : l'état en mémoire reste valide pour la session */
    }
  };

  return {
    get: () => state,
    set: (next) => {
      state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
      persist();
      listeners.forEach((l) => l());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset: () => {
      state = seed();
      persist();
      listeners.forEach((l) => l());
    },
  };
}
