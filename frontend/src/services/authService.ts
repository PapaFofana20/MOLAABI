import { STORAGE_KEYS } from "@/utils/constants";
import { apiUrl } from "./apiConfig";
import { clearSensitiveStores, createMemoryStore } from "./storage";

export interface AdminSession {
  token: string;
  identifier: string;
  name: string;
  role?: string;
  signedAt: string;
  expiresAt: string;
}

interface LoginResponse {
  token?: unknown;
  name?: string;
  email?: string;
  expiresAt?: string;
  role?: string;
}

/**
 * Session administrateur gardée EN MÉMOIRE uniquement.
 *
 * Le jeton d'accès ne doit jamais être écrit dans `localStorage` : il y serait
 * lisible par n'importe quel script de la page (exfiltration par XSS). La
 * session est restaurée après rechargement par `bootstrap()` grâce au cookie
 * httpOnly de rafraîchissement — l'utilisateur ne voit aucune différence.
 */
const store = createMemoryStore<AdminSession | null>(() => null);

/**
 * Purge l'ancienne session persistée en clair par les versions précédentes.
 * Sans cela, un jeton valide resterait stocké indéfiniment sur les postes déjà
 * utilisés.
 */
try {
  window.localStorage.removeItem(STORAGE_KEYS.session);
} catch {
  /* stockage indisponible (navigation privée stricte) */
}

/**
 * Marqueur de déconnexion volontaire.
 *
 * Un cookie httpOnly ne peut pas être effacé par JavaScript : si l'appel de
 * déconnexion échoue (hors ligne, 5xx), le cookie resterait valide et la
 * session se restaurerait au rechargement. Ce drapeau bloque la restauration
 * tant qu'une connexion explicite n'a pas eu lieu.
 */
const LOGGED_OUT_KEY = `${STORAGE_KEYS.session}:logged-out`;

function hasLoggedOutMarker(): boolean {
  try {
    return window.localStorage.getItem(LOGGED_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

function setLoggedOutMarker(value: boolean): void {
  try {
    if (value) window.localStorage.setItem(LOGGED_OUT_KEY, "1");
    else window.localStorage.removeItem(LOGGED_OUT_KEY);
  } catch {
    /* stockage indisponible */
  }
}

const REFRESH_MARGIN_MS = 60_000;

/** Erreur d'authentification portant le statut HTTP (401 = session refusée). */
class AuthRequestError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "AuthRequestError";
  }
}

// Mutex pour éviter les appels refresh() concurrents (H-04)
let refreshMutex: Promise<string> | null = null;

async function post(path: string, body: unknown, token?: string): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(apiUrl(path), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    // Le refresh token est un cookie httpOnly : il doit accompagner chaque appel d'auth.
    credentials: "include",
  });
}

function validToken(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

async function login(identifier: string, password: string): Promise<AdminSession> {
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
  // Le refresh token n'est plus transmis au client : il vit dans un cookie httpOnly.
  if (!validToken(data.token)) throw new Error("Réponse d'authentification invalide.");
  const session: AdminSession = {
    token: data.token,
    identifier: data.email || identifier,
    name: data.name || "Administrateur",
    role: data.role,
    signedAt: new Date().toISOString(),
    expiresAt:
      typeof data.expiresAt === "string" && data.expiresAt
        ? data.expiresAt
        : new Date(Date.now() + 15 * 60_000).toISOString(),
  };
  store.set(session);
  setLoggedOutMarker(false);
  return session;
}

/** Rafraîchit le jeton d'accès via le cookie httpOnly et remplace la session locale. */
async function refresh(): Promise<string> {
  // Si un refresh est déjà en cours, l'attendre (mutex)
  if (refreshMutex) return refreshMutex;

  refreshMutex = (async () => {
    try {
      // Après une déconnexion volontaire, ne jamais ressusciter la session
      // depuis le cookie tant qu'une connexion explicite n'a pas eu lieu.
      if (!store.get()?.token && hasLoggedOutMarker()) {
        throw new AuthRequestError("Session terminée", 401);
      }
      const response = await post("/api/auth/refresh", {});
      if (!response.ok) throw new AuthRequestError("Session expirée", response.status);
      const data = (await response.json()) as LoginResponse;
      if (!validToken(data.token)) throw new AuthRequestError("Session invalide");
      const current = store.get();
      store.set({
        token: data.token,
        identifier: current?.identifier || data.email || "",
        name: current?.name || data.name || "Administrateur",
        role: data.role || current?.role,
        signedAt: current?.signedAt || new Date().toISOString(),
        expiresAt:
          typeof data.expiresAt === "string" && data.expiresAt
            ? data.expiresAt
            : new Date(Date.now() + 15 * 60_000).toISOString(),
      });
      return data.token;
    } catch (error) {
      // Seul un refus explicite du serveur (401/403) invalide la session locale.
      // Un incident réseau ou un 5xx est transitoire (réveil Render, coupure) :
      // on conserve la session pour pouvoir réessayer, sans déconnexion forcée.
      const status = error instanceof AuthRequestError ? error.status : undefined;
      if (status === 401 || status === 403) store.set(null);
      throw error;
    } finally {
      refreshMutex = null;
    }
  })();

  return refreshMutex;
}

/** Tente de restaurer une session à partir du cookie, une seule fois au démarrage. */
async function bootstrap(): Promise<boolean> {
  if (store.get()?.token) return true;
  if (hasLoggedOutMarker()) return false;
  try {
    await refresh();
    return true;
  } catch {
    return false;
  }
}

/** Retourne un jeton valide, en le rafraîchissant si nécessaire. */
async function getAccessToken(): Promise<string | null> {
  const session = store.get();
  if (!session?.token) {
    // Aucune session locale : le cookie peut encore permettre une restauration,
    // sauf après une déconnexion volontaire.
    if (hasLoggedOutMarker()) return null;
    try {
      return await refresh();
    } catch {
      return null;
    }
  }
  const expiresAt = Date.parse(session.expiresAt);
  const needsRefresh = !Number.isFinite(expiresAt) || expiresAt - Date.now() < REFRESH_MARGIN_MS;
  if (!needsRefresh) return session.token;

  const previousToken = session.token;
  try {
    const token = await refresh();
    // Évite la boucle de rafraîchissements séquentiels : un appel concurrent a
    // peut-être déjà remplacé le jeton local pendant celui-ci.
    const current = store.get();
    if (current?.token && current.token !== previousToken && current.token !== token) {
      return current.token;
    }
    return token;
  } catch {
    return null;
  }
}

async function isAuthenticated(): Promise<boolean> {
  return (await getAccessToken()) !== null;
}

async function logout(): Promise<void> {
  // Effacer l'état local immédiatement : une déconnexion ne doit jamais
  // dépendre du réseau. Le cookie httpOnly reste envoyé ci-dessous pour la
  // révocation côté serveur.
  setLoggedOutMarker(true);
  store.set(null);
  clearSensitiveStores();
  try {
    // Le cookie suffit à révoquer la session : aucun token requis.
    const response = await post("/api/auth/logout", {});
    if (!response.ok) {
      // Ne pas masquer un échec serveur : si le cookie n'a pas été effacé, la
      // session pourrait se restaurer au prochain chargement.
      console.warn(`[Auth] Révocation serveur en échec (${response.status}).`);
    }
  } catch {
    /* déconnexion locale déjà appliquée */
  }
}

export const authService = {
  store,
  login,
  refresh,
  bootstrap,
  getAccessToken,
  isAuthenticated,
  logout,
};
