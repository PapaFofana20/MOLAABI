import { STORAGE_KEYS } from "@/utils/constants";
import { apiUrl } from "./apiConfig";
import { createPersistedStore } from "./storage";

export interface AdminSession {
  token: string;
  refreshToken?: string;
  identifier: string;
  name: string;
  role?: string;
  signedAt: string;
  expiresAt: string;
}

interface LoginResponse {
  token: string;
  refreshToken?: string;
  name?: string;
  email?: string;
  expiresAt?: string;
  role?: string;
}

const store = createPersistedStore<AdminSession | null>(STORAGE_KEYS.session, () => null);
const REFRESH_MARGIN_MS = 60_000;

// Mutex pour éviter les appels refresh() concurrents (H-04)
let refreshMutex: Promise<string> | null = null;

async function post(path: string, body: unknown, token?: string): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(apiUrl(path), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

export const authService = {
  store,

  async login(identifier: string, password: string): Promise<AdminSession> {
    const response = await post("/api/auth/login", { email: identifier, password });
    if (!response.ok) {
      let message = "Identifiants incorrects.";
      try {
        const body = await response.json();
        message = body.error || message;
      } catch {
        /* réponse non JSON */
      }
      throw new Error(message);
    }
    const data = (await response.json()) as LoginResponse;
    const session: AdminSession = {
      token: data.token,
      refreshToken: data.refreshToken,
      identifier: data.email || identifier,
      name: data.name || "Administrateur",
      role: data.role,
      signedAt: new Date().toISOString(),
      expiresAt: data.expiresAt || new Date(Date.now() + 15 * 60_000).toISOString(),
    };
    store.set(session);
    return session;
  },

  /** Rafraîchit le jeton d'accès et remplace la session (rotation du refresh token). */
  async refresh(): Promise<string> {
    // Si un refresh est déjà en cours, l'attendre (mutex)
    if (refreshMutex) return refreshMutex;

    const current = store.get();
    if (!current?.refreshToken) {
      throw new Error("Session non rafraîchissable");
    }

    refreshMutex = (async () => {
      try {
        const response = await post("/api/auth/refresh", { refreshToken: current.refreshToken });
        if (!response.ok) {
          store.set(null);
          throw new Error("Session expirée");
        }
        const data = (await response.json()) as LoginResponse;
        store.set({
          ...current,
          token: data.token,
          refreshToken: data.refreshToken || current.refreshToken,
          role: data.role || current.role,
          expiresAt: data.expiresAt || new Date(Date.now() + 15 * 60_000).toISOString(),
        });
        return data.token;
      } finally {
        refreshMutex = null;
      }
    })();

    return refreshMutex;
  },

  /** Retourne un jeton valide, en le rafraîchissant si nécessaire. */
  async getAccessToken(): Promise<string | null> {
    const session = store.get();
    if (!session?.token) return null;
    if (!session.refreshToken) {
      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        store.set(null);
        return null;
      }
      return session.token;
    }
    if (new Date(session.expiresAt).getTime() - Date.now() < REFRESH_MARGIN_MS) {
      return this.refresh();
    }
    return session.token;
  },

  async isAuthenticated(): Promise<boolean> {
    return (await this.getAccessToken()) !== null;
  },

  async logout(): Promise<void> {
    const session = store.get();
    store.set(null);
    if (!session?.token) return;
    try {
      await post("/api/auth/logout", { refreshToken: session.refreshToken }, session.token);
    } catch {
      /* déconnexion locale toujours appliquée */
    }
  },
};
