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

const sensitiveClearCallbacks = new Set<() => void>();

/** Enregistre un nettoyage à exécuter lors d'une déconnexion (données personnelles). */
export function registerSensitiveClear(fn: () => void): () => void {
  sensitiveClearCallbacks.add(fn);
  return () => sensitiveClearCallbacks.delete(fn);
}

/** Vide tous les stores contenant des données sensibles. */
export function clearSensitiveStores(): void {
  sensitiveClearCallbacks.forEach((fn) => {
    try {
      fn();
    } catch {
      /* un store défaillant ne doit pas empêcher les autres d'être nettoyés */
    }
  });
}

/**
 * Store NON persistant, pour les données qui ne doivent jamais toucher le
 * stockage du navigateur (jeton d'accès administrateur).
 *
 * Il expose exactement la même interface que `createPersistedStore`, donc
 * `useStore()` fonctionne à l'identique. La session est restaurée au
 * rechargement via `authService.bootstrap()`, qui utilise le cookie httpOnly.
 */
export function createMemoryStore<T>(seed: () => T): PersistedStore<T> {
  const listeners = new Set<() => void>();
  let state: T = seed();

  const emit = () => listeners.forEach((listener) => listener());

  return {
    get: () => state,
    set: (next) => {
      state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset: () => {
      state = seed();
      emit();
    },
  };
}

export function createPersistedStore<T>(
  key: string,
  seed: () => T,
  validate?: (raw: unknown) => T | null,
): PersistedStore<T> {
  const listeners = new Set<() => void>();

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        const value = validate ? validate(parsed) : (parsed as T);
        if (value !== null) return value;
      }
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
