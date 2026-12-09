/**
 * Zones de livraison et tarifs.
 *
 * Le tarif d'une zone s'applique au moment de la commande, sauf si le panier
 * atteint le seuil de livraison offerte (`settings.freeDeliveryThreshold`).
 *
 * Source unique de vérité : le tarif envoyé au serveur est recalculé côté
 * backend à partir de cette même liste, donc un client ne peut pas le forcer.
 */
export interface DeliveryZone {
  id: string;
  label: string;
  fee: number;
  areas: readonly string[];
}

export const DELIVERY_ZONES: readonly DeliveryZone[] = [
  {
    id: "zone-1",
    label: "Zone 1",
    fee: 1000,
    areas: ["Scat Urbam", "HLM Grand Yoff", "Liberté 6", "Sipress", "Sicap Foire"],
  },
  {
    id: "zone-2",
    label: "Zone 2",
    fee: 1500,
    areas: ["Liberté 1", "Liberté 2", "Liberté 3", "Liberté 4", "Liberté 5", "Sacré-Cœur 1", "Sacré-Cœur 2", "Sacré-Cœur 3", "Cité Keur Gorgui"],
  },
  {
    id: "zone-3",
    label: "Zone 3",
    fee: 2000,
    areas: ["Mermoz", "Point E", "Gueule Tapée", "Fann Hock", "Médina", "Fass", "Colobane", "Centenaire"],
  },
  {
    id: "zone-4",
    label: "Zone 4",
    fee: 2000,
    areas: ["Ouest Foire", "Nord Foire", "Golf", "Parcelles", "Yoff"],
  },
  {
    id: "zone-5",
    label: "Zone 5",
    fee: 5000,
    areas: ["Diamaguène", "Petit Mbao", "Keur Massar", "Zac Mbao", "Keur Mbaye Fall", "Yeumbeul"],
  },
  {
    id: "zone-6",
    label: "Zone 6",
    fee: 2000,
    areas: ["Sandaga", "Dakar Plateau", "Gibraltar"],
  },
  {
    id: "zone-7",
    label: "Zone 7",
    fee: 2000,
    areas: ["Ouakam", "Ngor", "Almadies", "Mamelles"],
  },
  {
    id: "zone-8",
    label: "Zone 8",
    fee: 3000,
    areas: ["Guédiawaye", "Malika"],
  },
] as const;

export function findZoneById(id: string | undefined | null): DeliveryZone | undefined {
  if (!id) return undefined;
  return DELIVERY_ZONES.find((zone) => zone.id === id);
}

/** Libellé compact pour l'affichage : « Zone 1 — 1 000 FCFA ». */
export function zoneFeeLabel(zone: DeliveryZone): string {
  return `${zone.label} — ${zone.fee.toLocaleString("fr-FR")} FCFA`;
}
