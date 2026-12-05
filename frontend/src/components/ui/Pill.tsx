import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

export type PillTone = "solid" | "gold" | "soft" | "outline" | "dark" | "muted";

const tones: Record<PillTone, string> = {
  solid: "bg-gold-deep text-ivory",
  gold: "bg-gold/45 text-brown",
  soft: "bg-champagne text-brown border border-gold/40",
  outline: "border border-gold-deep text-gold-deep bg-transparent",
  dark: "bg-brown text-ivory",
  muted: "bg-brown/10 text-brown/65",
};

interface PillProps {
  label: string;
  tone?: PillTone;
  icon?: string;
  className?: string;
}

/** Badge / indicateur générique — uniquement des nuances de la palette officielle. */
export function Pill({ label, tone = "soft", icon, className }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold",
        tones[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} filled className="text-[14px]" />}
      {label}
    </span>
  );
}
