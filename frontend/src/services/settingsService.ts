import { defaultSettings } from "@/data/settings";
import type { ShopSettings } from "@/types/dashboard";
import { STORAGE_KEYS } from "@/utils/constants";
import { wait } from "@/utils/helpers";
import { createPersistedStore } from "./storage";
import { authService } from "./authService";

const store = createPersistedStore<ShopSettings>(STORAGE_KEYS.settings, () => defaultSettings);

const API_BASE = import.meta.env.VITE_API_URL || "";

function authHeaders(): Record<string, string> {
  const session = authService.store.get();
  const token = session?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Charge les paramètres depuis l'API backend (Supabase) et les met dans le store local.
 * Vide d'abord le stockage local pour que l'API soit la source de vérité unique.
 */
export async function loadSettings(): Promise<void> {
  store.set(() => defaultSettings);

  try {
    const res = await fetch(`${API_BASE}/api/settings`, { headers: authHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data === "object") {
      store.set(data as ShopSettings);
    }
  } catch {
    // API indisponible : le store reste aux valeurs par défaut jusqu'à prochaine tentative
  }
}

export const settingsService = {
  store,
  loadSettings,
  async update(next: ShopSettings): Promise<void> {
    await wait(500);
    store.set(next);
    // Synchronise avec l'API
    try {
      await fetch(`${API_BASE}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(next),
      });
    } catch {
      // API indisponible
    }
  },
  async reset(): Promise<void> {
    await wait(300);
    store.reset();
  },
};
