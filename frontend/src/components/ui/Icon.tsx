import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

interface IconProps {
  /** Nom du symbole Google Material Symbols (ex. "shopping_bag"). */
  name: string;
  className?: string;
  filled?: boolean;
  weight?: number;
  style?: CSSProperties;
}

export function Icon({ name, className, filled = false, weight = 300, style }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("material-symbols-outlined select-none", className)}
      style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' 24`, ...style }}
    >
      {name}
    </span>
  );
}
