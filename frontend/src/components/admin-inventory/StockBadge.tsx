import { Pill } from "@/components/ui/Pill";
import { LOW_STOCK_THRESHOLD } from "@/utils/constants";

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Pill label="Épuisé" tone="dark" icon="block" />;
  if (stock <= LOW_STOCK_THRESHOLD) return <Pill label={`Faible · ${stock}`} tone="gold" icon="warning" />;
  return <Pill label={`${stock} en stock`} tone="soft" icon="check_circle" />;
}
