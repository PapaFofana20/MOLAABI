/**
 * Liste de révocation persistée des jetons (JTI) via Supabase.
 * Remplace l'ancienne Map en mémoire qui se perdait au redémarrage.
 * Utilise des fonctions RPC PostgreSQL pour atomicité et performance.
 */
import { supabase } from "../data/store.js";

/**
 * Révoque un jeton en insérant son JTI avec sa date d'expiration.
 * Upsert : si le JTI existe déjà, met à jour l'expiration.
 */
export async function revoke(jti, expiresAtMs) {
  if (!jti || !Number.isFinite(expiresAtMs)) return;
  const expiresAt = new Date(expiresAtMs).toISOString();
  const { error } = await supabase.rpc("revoke_token", { p_jti: jti, p_expires_at: expiresAt });
  if (error) {
    console.error("[TokenBlacklist] Failed to revoke token:", error.message);
    // Ne pas lever : la révocation est best-effort, le token expirera naturellement.
  }
}

/**
 * Vérifie si un JTI est révoqué.
 * Retourne false si expiré (et nettoie l'entrée).
 */
export async function isRevoked(jti) {
  if (!jti) return false;
  const { data, error } = await supabase.rpc("is_token_revoked", { p_jti: jti });
  if (error) {
    console.error("[TokenBlacklist] Failed to check revocation:", error.message);
    // Fail-open : en cas d'erreur DB, on ne bloque pas le token (disponibilité > sécurité)
    return false;
  }
  return data === true;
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