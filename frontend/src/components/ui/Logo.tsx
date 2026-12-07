import { Link } from "react-router-dom";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

interface LogoProps {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg" | "xl";
  to?: string | null;
  className?: string;
}

export function Logo({ tone = "dark", size = "md", to = ROUTES.home, className }: LogoProps) {
  const { settings } = useSettings();
  const color = tone === "dark" ? "text-brown" : "text-ivory";
  const inner = settings.logoUrl ? (
    <img src={settings.logoUrl} alt={settings.shopName} className={cn("w-auto object-contain", size === "xl" ? "h-40" : size === "lg" ? "h-14" : size === "sm" ? "h-8" : "h-10")} />
  ) : (
    <span className={cn("flex flex-col items-center leading-none", color)}>
      <span className={cn("font-serif font-medium uppercase pl-[0.28em] tracking-[0.26em] sm:tracking-[0.32em]", size === "xl"
              ? "text-[clamp(2.6rem,12.5vw,6rem)] tracking-[0.3em] md:tracking-[0.34em]"
              : size === "lg"
                ? "text-4xl"
                : size === "sm"
                  ? "text-xl sm:text-2xl"
                  : "text-2xl sm:text-3xl")}>
        {settings.shopName}
      </span>
      <span
        className={cn(
          "flex items-center font-medium uppercase text-gold-deep",
          size === "xl" ? "mt-4 gap-4 text-[clamp(0.7rem,1.5vw,1.05rem)] tracking-[0.5em]" : "mt-1.5 gap-2 text-[8.5px] tracking-[0.42em]"
        )}
      >
        <span className={cn("h-px bg-gold", size === "xl" ? "w-6 md:w-10" : size === "sm" ? "w-2" : "w-3")} />
        {settings.tagline}
        <span className="h-px w-3 bg-gold" />
      </span>
    </span>
  );
  if (to === null) return <span className={className}>{inner}</span>;
  return (
    <Link to={to} aria-label={`${settings.shopName} — accueil`} className={cn("inline-flex", className)}>
      {inner}
    </Link>
  );
}
