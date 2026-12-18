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

/** Réponse 401 synthétique : jamais de replay anonyme d'une requête authentifiée. */
function unauthorizedResponse(): Response {
  return new Response(JSON.stringify({ error: "Session expirée" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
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
    return fetch(apiUrl(path), { ...init, headers: requestHeaders, credentials: "include" });
  };

  let token = auth ? await authService.getAccessToken() : null;
  let response = await send(token);

  // Un 401 est renvoyé par le middleware d'authentification AVANT que le
  // handler n'agisse : la requête n'a eu aucun effet de bord, quel que soit
  // le verbe. On peut donc rejouer aussi un POST/PUT/PATCH/DELETE après
  // rafraîchissement (l'ancienne restriction aux méthodes idempotentes
  // faisait échouer ces actions dès que le jeton expirait).
  const shouldRetry = auth && retryOnUnauthorized && response.status === 401 && !!token;

  if (shouldRetry) {
    try {
      // authService.refresh() possède déjà son propre mutex : pas de mutex local ici.
      token = await authService.refresh();
      response = await send(token);
    } catch {
      // Un échec transitoire (réseau, 5xx) ne doit pas détruire la session :
      // refresh() ne vide le store que sur un refus explicite (401/403).
      if (authService.store.get() === null) await authService.logout();
      return unauthorizedResponse();
    }
    if (response.status === 401) {
      await authService.logout();
      return unauthorizedResponse();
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
  const contentType = response.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new ApiError("Réponse non JSON du serveur (Content-Type inattendu)", 502);
  }
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError("Réponse JSON invalide du serveur", 502);
  }
}

/** Taille de page maximale acceptée par le backend (`paginationFrom`). */
const PAGE_LIMIT = 200;
/** Garde-fou : 10 pages = 2 000 éléments. Au-delà, on journalise une alerte. */
const MAX_PAGES = 10;

/**
 * Lit TOUTES les pages d'un endpoint de liste.
 *
 * Le backend plafonne `limit` à 200 ; un appel unique tronquait donc
 * silencieusement le catalogue à 50 produits et le back-office à 200 commandes
 * (audit 2026-12-10). On boucle jusqu'à épuisement.
 */
export async function apiJsonAll<T>(path: string, options: ApiFetchOptions = {}): Promise<T[]> {
  const separator = path.includes("?") ? "&" : "?";
  const all: T[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const batch = await apiJson<unknown[]>(
      `${path}${separator}limit=${PAGE_LIMIT}&offset=${page * PAGE_LIMIT}`,
      options,
    );
    if (!Array.isArray(batch)) break;
    all.push(...(batch as T[]));
    if (batch.length < PAGE_LIMIT) return all;
  }

  console.warn(
    `[MOLAABI] ${path} : limite de pagination atteinte (${all.length} éléments). ` +
      "Certains éléments ne sont pas affichés ; prévoir une pagination serveur.",
  );
  try {
    window.dispatchEvent(
      new CustomEvent("molaabi:pagination-warning", { detail: { path, count: all.length } }),
    );
  } catch {
    /* environnement sans window */
  }
  return all;
}
