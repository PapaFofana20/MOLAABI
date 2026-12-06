import type { PersistedStore } from "./storage";

export interface LoadState {
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const initial: LoadState = { loading: false, loaded: false, error: null };

function createLoadStore(): PersistedStore<LoadState> {
  let state: LoadState = { ...initial };
  const listeners = new Set<() => void>();
  const set = (next: LoadState | ((prev: LoadState) => LoadState)) => {
    state = typeof next === "function" ? next(state) : next;
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => state,
    set,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset: () => set({ ...initial }),
  };
}

export const productLoad = createLoadStore();
export const orderLoad = createLoadStore();
export const settingsLoad = createLoadStore();
