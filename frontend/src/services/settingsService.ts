import { defaultSettings } from "@/data/settings";
import type { ShopSettings } from "@/types/dashboard";
import { STORAGE_KEYS } from "@/utils/constants";
import { wait } from "@/utils/helpers";
import { createPersistedStore } from "./storage";

const store = createPersistedStore<ShopSettings>(STORAGE_KEYS.settings, () => defaultSettings);

export const settingsService = {
  store,
  async update(next: ShopSettings): Promise<void> {
    await wait(500);
    store.set(next);
  },
  async reset(): Promise<void> {
    await wait(300);
    store.reset();
  },
};
