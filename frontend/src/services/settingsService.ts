import { defaultSettings } from "@/data/settings";
import type { ShopSettings } from "@/types/dashboard";
import type { PaymentMethod } from "@/types/order";
import { STORAGE_KEYS } from "@/utils/constants";
import { apiJson } from "./api";
import { settingsLoad } from "./loadingState";
import { createPersistedStore } from "./storage";

const store = createPersistedStore<ShopSettings>(STORAGE_KEYS.settings, () => defaultSettings);

const stringOr = (value: unknown, fallback: string): string =>
  typeof value === "string" && value.length > 0 ? value : fallback;
const nonNegative = (value: unknown, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, n) : fallback;
};
const PAYMENT_METHOD_KEYS: PaymentMethod[] = ["wave", "orange_money", "cash_on_delivery"];

/** Fusionne la réponse API avec les valeurs par défaut : jamais de remplacement aveugle. */
export function normalizeSettings(raw: unknown): ShopSettings {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const methods = row.paymentMethods && typeof row.paymentMethods === "object"
    ? (row.paymentMethods as Record<string, unknown>)
    : {};
  const paymentMethods = {} as ShopSettings["paymentMethods"];
  for (const key of PAYMENT_METHOD_KEYS) paymentMethods[key] = methods[key] === true;
  if (!Object.values(paymentMethods).some(Boolean)) paymentMethods.cash_on_delivery = true;

  return {
    shopName: stringOr(row.shopName, defaultSettings.shopName),
    tagline: stringOr(row.tagline, defaultSettings.tagline),
    logoUrl: stringOr(row.logoUrl, defaultSettings.logoUrl),
    email: stringOr(row.email, defaultSettings.email),
    phone: stringOr(row.phone, defaultSettings.phone),
    whatsapp: stringOr(row.whatsapp, defaultSettings.whatsapp),
    address: stringOr(row.address, defaultSettings.address),
    city: stringOr(row.city, defaultSettings.city),
    openingHours: stringOr(row.openingHours, defaultSettings.openingHours),
    instagram: stringOr(row.instagram, defaultSettings.instagram),
    facebook: stringOr(row.facebook, defaultSettings.facebook),
    tiktok: stringOr(row.tiktok, defaultSettings.tiktok),
    deliveryFee: nonNegative(row.deliveryFee, defaultSettings.deliveryFee),
    freeDeliveryThreshold: nonNegative(row.freeDeliveryThreshold, defaultSettings.freeDeliveryThreshold),
    deliveryInfo: stringOr(row.deliveryInfo, defaultSettings.deliveryInfo),
    paymentMethods,
  };
}

let loadPromise: Promise<void> | null = null;

export function loadSettings(force = false): Promise<void> {
  if (!force && settingsLoad.get().loaded) return Promise.resolve();
  if (!force && loadPromise) return loadPromise;

  settingsLoad.set({ loading: true, loaded: false, error: null });
  loadPromise = (async () => {
    try {
      const data = await apiJson<unknown>("/api/settings", { auth: false });
      store.set(normalizeSettings(data));
      settingsLoad.set({ loading: false, loaded: true, error: null });
    } catch (error) {
      // Valeurs par défaut conservées ; l'erreur est exposée à l'UI.
      settingsLoad.set({
        loading: false,
        loaded: false,
        error: error instanceof Error ? error.message : "Impossible de charger les paramètres",
      });
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

export const reloadSettings = () => loadSettings(true);

export const settingsService = {
  store,
  loadSettings,
  reloadSettings,
  async update(next: ShopSettings): Promise<void> {
    const updated = await apiJson<unknown>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(next),
    });
    store.set(normalizeSettings(updated));
  },
  async reset(): Promise<void> {
    const updated = await apiJson<unknown>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(defaultSettings),
    });
    store.set(normalizeSettings(updated));
  },
};
