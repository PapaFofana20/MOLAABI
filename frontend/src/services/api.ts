import { apiUrl } from "./apiConfig";
import { authService } from "./authService";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "headers"> {
  headers?: HeadersInit;
  /** Faut-il joindre le token d'accès ? (défaut : true) */
  auth?: boolean;
  /** Tenter un rafraîchissement du token sur 401 (défaut : true pour méthodes idempotentes) */
  retryOnUnauthorized?: boolean;
  /** Clé d'idempotence pour les requêtes non-idempotentes (POST) */
  idempotencyKey?: string;
}

// Mutex global pour éviter les rafraîchissements de token concurrents (H-04)
let refreshPromise: Promise<string> | null = null;
async function getRefreshedToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = authService.refresh().finally(() => { refreshPromise = null; });
  return refreshPromise;
}

/** Détermine si une méthode HTTP est idempotente (sûre à réessayer automatiquement). */
function isIdempotentMethod(method?: string): boolean {
  const m = (method || "GET").toUpperCase();
  return ["GET", "HEAD", "OPTIONS", "PUT", "DELETE", "PATCH"].includes(m);
}

/** Fetch centralisé : token à jour, erreurs HTTP détectées, une seule config d'URL. */
export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const { auth = true, retryOnUnauthorized = true, headers, idempotencyKey, ...init } = options;

  const send = (token: string | null) => {
    const requestHeaders = new Headers(headers);
    if (init.body !== undefined && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }
    if (auth && token) requestHeaders.set("Authorization", `Bearer ${token}`);
    if (idempotencyKey) requestHeaders.set("Idempotency-Key", idempotencyKey);
    return fetch(apiUrl(path), { ...init, headers: requestHeaders });
  };

  let token = auth ? await authService.getAccessToken() : null;
  let response = await send(token);

  // Ne réessayer qu'avec une méthode idempotente pour éviter les doubles exécutions (M-04)
  const shouldRetry = auth && retryOnUnauthorized && response.status === 401 && token && isIdempotentMethod(init.method);

  if (shouldRetry) {
    try {
      token = await getRefreshedToken(); // Utilise le mutex pour éviter les refresh concurrents
      response = await send(token);
    } catch {
      authService.logout();
      response = await send(null);
    }
  }

  return response;
}

/** Fetch + contrôle de res.ok + lecture JSON. Toute erreur est propagée à l'appelant. */
export async function apiJson<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const response = await apiFetch(path, options);
  if (!response.ok) {
    let payload: { error?: string; details?: unknown } = {};
    try {
      payload = await response.json();
    } catch {
      /* réponse non JSON */
    }
    throw new ApiError(payload.error || `Erreur ${response.status}`, response.status, payload.details);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
