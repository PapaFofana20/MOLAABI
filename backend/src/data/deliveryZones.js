/**
 * Zones de livraison et tarifs — source de vérité côté serveur.
 *
 * Doit rester aligné avec `frontend/src/utils/deliveryZones.ts`. Le tarif
 * envoyé par le client n'est jamais utilisé : il est recalculé ici à partir
 * de la zone choisie, pour qu'un client ne puisse pas forcer un frais à 0.
 */
export const DELIVERY_ZONES = {
  "zone-1": { label: "Zone 1", fee: 1000 },
  "zone-2": { label: "Zone 2", fee: 1500 },
  "zone-3": { label: "Zone 3", fee: 2000 },
  "zone-4": { label: "Zone 4", fee: 2000 },
  "zone-5": { label: "Zone 5", fee: 5000 },
  "zone-6": { label: "Zone 6", fee: 2000 },
  "zone-7": { label: "Zone 7", fee: 2000 },
  "zone-8": { label: "Zone 8", fee: 3000 },
};

/** Retourne le tarif d'une zone, ou null si l'identifiant est inconnu. */
export function zoneFee(zoneId) {
  const zone = DELIVERY_ZONES[String(zoneId ?? "").trim()];
  return zone ? zone.fee : null;
}

/** Libellé lisible d'une zone (pour l'historique et les notifications). */
export function zoneLabel(zoneId) {
  const zone = DELIVERY_ZONES[String(zoneId ?? "").trim()];
  return zone ? zone.label : String(zoneId ?? "");
}
