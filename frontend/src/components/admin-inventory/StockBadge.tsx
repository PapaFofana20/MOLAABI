import { Pill } from "@/components/ui/Pill";

/**
 * Statut de disponibilité d'un produit.
 *
 * La boutique raisonne en « en stock / rupture », pas en unités : aucun
 * nombre n'est affiché, même si la base conserve une quantité technique
 * (voir IN_STOCK_QUANTITY).
 */
export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Pill label="Rupture de stock" tone="dark" icon="block" />;
  return <Pill label="En stock" tone="soft" icon="check_circle" />;
}
