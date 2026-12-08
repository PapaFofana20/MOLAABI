/**
 * Liste de révocation persistée des jetons (JTI) via Supabase.
 * Remplace l'ancienne Map en mémoire qui se perdait au redémarrage.
 * Utilise des fonctions RPC PostgreSQL pour atomicité et performance.
 */
import { supabase } from "../data/store.js";

/**
 * Cache local à court terme : absorbe les pannes DB brèves sans ouvrir la porte
 * aux jetons révoqués. TTL volontairement court (30 s) pour borner la fenêtre.
 */
const CACHE_TTL_MS = 30_000;
const CACHE_MAX_ENTRIES = 5_000;
const cache = new Map(); // jti -> { revoked: boolean, expires: number }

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
    // Éviction FIFO simple : la Map conserve l'ordre d'insertion.
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(jti, { revoked, expires: Date.now() + CACHE_TTL_MS });
}

/**
 * Révoque un jeton en insérant son JTI avec sa date d'expiration.
 * Upsert : si le JTI existe déjà, met à jour l'expiration.
 */
export async function revoke(jti, expiresAtMs) {
  if (!jti || !Number.isFinite(expiresAtMs)) return;
  // Effet immédiat dans ce processus, même si l'écriture DB échoue ci-dessous.
  writeCache(jti, true);
  const expiresAt = new Date(expiresAtMs).toISOString();
  const { error } = await supabase.rpc("revoke_token", { p_jti: jti, p_expires_at: expiresAt });
  if (error) {
    console.error("[TokenBlacklist] Failed to revoke token:", error.message);
    // Ne pas lever : la révocation est best-effort, le token expirera naturellement.
  }
}

/**
 * Vérifie si un JTI est révoqué.
 * Fail-closed : si la DB est injoignable et que le cache ne répond pas,
 * le jeton est considéré comme révoqué (refus) — une panne ne doit pas
 * ressusciter des jetons déjà révoqués.
 */
export async function isRevoked(jti) {
  if (!jti) return false;

  const cached = readCache(jti);
  if (cached !== null) return cached;

  const { data, error } = await supabase.rpc("is_token_revoked", { p_jti: jti });
  if (error) {
    console.error("[TokenBlacklist] Failed to check revocation (fail-closed):", error.message);
    return true;
  }
  const revoked = data === true;
  writeCache(jti, revoked);
  return revoked;
}

/**
 * Nettoie les tokens expirés (appelable via cron ou manuellement).
 * Retourne le nombre d'entrées supprimées.
 */
export async function cleanupExpired() {
  const { data, error } = await supabase.rpc("cleanup_expired_revoked_tokens");
  if (error) {
    console.error("[TokenBlacklist] Cleanup failed:", error.message);
    return 0;
  }
  return data ?? 0;
}

/**
 * Pour compatibilité : ancien clearRevoked (vidait la Map).
 * Maintenant : nettoie les expirés.
 */
export async function clearRevoked() {
  return cleanupExpired();
}