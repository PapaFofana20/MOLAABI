/**
 * Marqueur de retour du détour WhatsApp.
 *
 * Après « Passer ma commande », le client part sur WhatsApp envoyer son
 * récapitulatif. On mémorise le numéro de la commande pendant ce détour : au
 * retour sur le site, la page de commande affiche la confirmation (animation,
 * reçu, téléchargement) au lieu d'un panier vide.
 *
 * sessionStorage : limité à l'onglet et effacé à sa fermeture, comme les
 * commandes. Une expiration courte évite de ressusciter une ancienne
 * confirmation si le client revient bien plus tard.
 */
const PENDING_CONFIRMATION_KEY = "molaabi:pending-confirmation";
const PENDING_CONFIRMATION_TTL_MS = 15 * 60 * 1000;

export function rememberPendingConfirmation(orderNumber: string): void {
  try {
    sessionStorage.setItem(
      PENDING_CONFIRMATION_KEY,
      JSON.stringify({ number: orderNumber, at: Date.now() }),
    );
  } catch {
    /* stockage indisponible : le retour affichera simplement la page de commande */
  }
}

/** Lit puis efface le marqueur (une seule fois). Ignore un marqueur expiré. */
export function takePendingConfirmation(): string | null {
  try {
    const raw = sessionStorage.getItem(PENDING_CONFIRMATION_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_CONFIRMATION_KEY);
    const parsed = JSON.parse(raw) as { number?: unknown; at?: unknown };
    if (typeof parsed.number !== "string" || !parsed.number) return null;
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > PENDING_CONFIRMATION_TTL_MS) return null;
    return parsed.number;
  } catch {
    return null;
  }
}
