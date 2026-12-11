/**
 * Liste de révocation persistée des jetons (JTI) via Supabase.
 * Utilise des fonctions RPC PostgreSQL pour atomicité et performance.
 *
 * Deux couches :
 *  - une table persistante (source de vérité) ;
 *  - un cache local court + un ensemble des JTI révoqués connus du processus,
 *    pour absorber une panne DB brève sans verrouiller tout le back-office
 *    ni ressusciter un jeton déjà révoqué dans ce processus.
 */
import { supabase } from "../data/store.js";

const CACHE_TTL_MS = 30_000;
const CACHE_MAX_ENTRIES = 5_000;
const cache = new Map(); // jti -> { revoked: boolean, expires: number }
const knownRevoked = new Map(); // jti -> expiresAtMs (révocations vues par ce processus)

function readCache(jti) {
  const hit = cache.get(jti);
  if (!hit) return null;
  if (hit.expires <= Date.now()) {
    cache.delete(jti);
    return null;
  }
  return hit.revoked;
}

function writeCache(jti, revoked) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(jti, { revoked, expires: Date.now() + CACHE_TTL_MS });
}

function pruneKnownRevoked() {
  const now = Date.now();
  for (const [jti, expiresAtMs] of knownRevoked) {
    if (expiresAtMs <= now) knownRevoked.delete(jti);
  }
}

/**
 * Révoque un jeton : l'écriture DB est la source de vérité.
 * En cas d'échec, on lève une erreur : le cache ne doit jamais faire croire
 * qu'une révocation a réussi alors qu'elle n'a pas été persistée (E-02).
 */
export async function revoke(jti, expiresAtMs) {
  if (!jti || !Number.isFinite(expiresAtMs)) return;
  const expiresAt = new Date(expiresAtMs).toISOString();
  const { error } = await supabase.rpc("revoke_token", { p_jti: jti, p_expires_at: expiresAt });
  if (error) {
    console.error("[TokenBlacklist] Failed to persist revocation:", error.message);
    const failure = new Error("Impossible de persister la révocation du jeton");
    failure.status = 503;
    throw failure;
  }
  writeCache(jti, true);
  pruneKnownRevoked();
  knownRevoked.set(jti, expiresAtMs);
}

/**
 * Révoque un JTI une seule fois (insertion stricte).
 *
 * Retourne true si ce processus a effectivement enregistré la révocation,
 * false si elle existait déjà (réutilisation d'un refresh token ou course
 * entre deux rotations). Lève 503 si la persistance est impossible : on ne
 * doit jamais émettre un nouveau couple sans avoir invalidé l'ancien.
 */
export async function revokeOnce(jti, expiresAtMs) {
  if (!jti || !Number.isFinite(expiresAtMs)) return false;
  const expiresAt = new Date(expiresAtMs).toISOString();
  const { error } = await supabase.from("revoked_tokens").insert({ jti, expires_at: expiresAt });
  if (!error) {
    writeCache(jti, true);
    pruneKnownRevoked();
    knownRevoked.set(jti, expiresAtMs);
    return true;
  }
  if (error.code === "23505") {
    // Déjà révoqué : le jeton a probablement déjà été tourné.
    writeCache(jti, true);
    return false;
  }
  console.error("[TokenBlacklist] Failed to persist one-time revocation:", error.message);
  const failure = new Error("Impossible de persister la révocation du jeton");
  failure.status = 503;
  throw failure;
}

/**
 * Vérifie si un JTI est révoqué.
 * - cache positif/négatif court : évite un RPC par requête ;
 * - DB indisponible : on refuse si le JTI est connu comme révoqué par ce
 *   processus, sinon on échoue ouvert (fail-open borné) pour ne pas rendre
 *   tout le back-office indisponible (M-01). Le jeton a déjà été vérifié
 *   cryptographiquement avant cet appel.
 */
export async function isRevoked(jti) {
  if (!jti) return false;

  const cached = readCache(jti);
  if (cached !== null) return cached;

  const { data, error } = await supabase.rpc("is_token_revoked", { p_jti: jti });
  if (error) {
    console.error("[TokenBlacklist] Revocation check unavailable (degraded):", error.message);
    pruneKnownRevoked();
    return knownRevoked.has(jti);
  }
  const revoked = data === true;
  writeCache(jti, revoked);
  if (revoked) {
    pruneKnownRevoked();
    knownRevoked.set(jti, Date.now() + CACHE_TTL_MS);
  }
  return revoked;
}

/** Nettoie les tokens expirés (appelable via cron ou manuellement). */
export async function cleanupExpired() {
  const { data, error } = await supabase.rpc("cleanup_expired_revoked_tokens");
  if (error) {
    console.error("[TokenBlacklist] Cleanup failed:", error.message);
    return 0;
  }
  return data ?? 0;
}

/** Ancien alias, conservé pour compatibilité. */
export async function clearRevoked() {
  return cleanupExpired();
}
