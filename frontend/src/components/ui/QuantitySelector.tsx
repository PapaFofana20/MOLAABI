import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

interface QuantitySelectorProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
  label?: string;
}

export function QuantitySelector({ value, min = 1, max = 99, onChange, size = "md", label = "Quantité" }: QuantitySelectorProps) {
  const btn = cn(
    "flex items-center justify-center text-brown transition-colors hover:bg-champagne disabled:opacity-35 disabled:hover:bg-transparent",
    size === "md" ? "size-12" : "size-9",
  );
  return (
    // Sur mobile, le conteneur parent en `flex-col` étire ce groupe sur toute la
    // largeur : sans justify-center, les boutons restent collés à gauche. Le
    // groupe n'est pas forcé en pleine largeur pour ne pas casser le panier, où
    // il partage une ligne avec « Retirer ».
    <div role="group" aria-label={label} className="inline-flex items-center justify-center border border-gold/60 bg-ivory sm:justify-start">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Diminuer la quantité">
        <Icon name="remove" className="text-[18px]" />
      </button>
      <span aria-live="polite" className={cn("text-center font-medium tabular-nums text-brown", size === "md" ? "w-10 text-base" : "w-8 text-sm")}>
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Augmenter la quantité">
        <Icon name="add" className="text-[18px]" />
      </button>
    </div>
  );
}
