import { Link } from "react-router-dom";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

interface LogoProps {
  tone?: "dark" | "light";
  size?: "md" | "lg";
  to?: string | null;
  className?: string;
}

export function Logo({ tone = "dark", size = "md", to = ROUTES.home, className }: LogoProps) {
  const { settings } = useSettings();
  const color = tone === "dark" ? "text-brown" : "text-ivory";
  const inner = settings.logoUrl ? (
    <img src={settings.logoUrl} alt={settings.shopName} className={cn("w-auto object-contain", size === "lg" ? "h-14" : "h-10")} />
  ) : (
    <span className={cn("flex flex-col items-center leading-none", color)}>
      <span className={cn("font-serif font-medium uppercase pl-[0.28em] tracking-[0.26em] sm:tracking-[0.32em]", size === "lg" ? "text-4xl" : "text-2xl sm:text-3xl")}>
        {settings.shopName}
      </span>
      <span className="mt-1.5 flex items-center gap-2 text-[8.5px] font-medium uppercase tracking-[0.42em] text-gold-deep">
        <span className="h-px w-3 bg-gold" />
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
