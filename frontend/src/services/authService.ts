import { STORAGE_KEYS } from "@/utils/constants";
import { wait } from "@/utils/helpers";
import { createPersistedStore } from "./storage";

export interface AdminSession {
  token: string;
  identifier: string;
  name: string;
  signedAt: string;
  expiresAt: string;
}

const store = createPersistedStore<AdminSession | null>(STORAGE_KEYS.session, () => null);

const API_BASE = (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || "http://localhost:4000";

export const authService = {
  store,
  async login(identifier: string, password: string): Promise<AdminSession> {
    await wait(400);
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: identifier, password }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: "Identifiants incorrects." }));
      throw new Error(body.error || "Identifiants incorrects. Vérifiez votre saisie et réessayez.");
    }
    const data = await res.json();
    const session: AdminSession = {
      token: data.token,
      identifier,
      name: data.name ?? "Aminata",
      signedAt: new Date().toISOString(),
      expiresAt: data.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
    store.set(session);
    return session;
  },
  async isAuthenticated(): Promise<boolean> {
    const session = store.get();
    if (!session) return false;
    if (new Date(session.expiresAt) <= new Date()) {
      store.set(null);
      return false;
    }
    return true;
  },
  logout(): void {
    store.set(null);
  },
};
