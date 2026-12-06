/**
 * Liste de révocation en mémoire des jetons (jti).
 * Limite connue : réinitialisée au redémarrage du processus. La révocation
 * permanente nécessiterait une table `revoked_tokens` dans Supabase ; le
 * mécanisme est isolé ici pour pouvoir être remplacé sans toucher aux routes.
 */
const revoked = new Map(); // jti -> timestamp d'expiration (ms)

export function revoke(jti, expiresAtMs) {
  if (!jti || !Number.isFinite(expiresAtMs)) return;
  revoked.set(jti, expiresAtMs);
  // Nettoyage paresseux des entrées expirées.
  if (revoked.size > 1000) {
    const now = Date.now();
    for (const [key, until] of revoked) if (until <= now) revoked.delete(key);
  }
}

export function isRevoked(jti) {
  if (!jti) return false;
  const until = revoked.get(jti);
  if (until === undefined) return false;
  if (until <= Date.now()) {
    revoked.delete(jti);
    return false;
  }
  return true;
}

export function clearRevoked() {
  revoked.clear();
}
