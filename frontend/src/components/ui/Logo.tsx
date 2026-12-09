import { Link } from "react-router-dom";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/utils/cn";
import { BRAND_LOGO_URL, ROUTES } from "@/utils/constants";

interface LogoProps {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg" | "xl";
  to?: string | null;
  className?: string;
}

/**
 * Logo officiel MOLAABI.
 *
 * L'asset est toujours utilisé, même si les paramètres distants ne sont pas
 * encore chargés ou ne contiennent pas de logo : la marque reste visible
 * partout (splash, en-tête, pied de page, administration).
 *
 * Les classes de taille sont écrites en dur : Tailwind ne génère pas de
 * classes construites dynamiquement.
 */
export function Logo({ tone = "dark", size = "md", to = ROUTES.home, className }: LogoProps) {
  const { settings } = useSettings();
  const src = settings.logoUrl || BRAND_LOGO_URL;

  const imageSize =
    size === "xl"
      ? "h-[clamp(12rem,55vh,22rem)]"
      : size === "lg"
        ? "h-20 sm:h-24"
        : size === "sm"
          ? "h-[72px] sm:h-20"
          : "h-14 sm:h-16";

  const inner = (
    <img
      src={src}
      alt={settings.shopName}
      className={cn(
        "w-auto max-w-full object-contain",
        imageSize,
        tone === "light" && "drop-shadow-[0_2px_10px_rgba(0,0,0,0.25)]",
      )}
    />
  );

  if (to === null) return <span className={cn("inline-flex", className)}>{inner}</span>;
  return (
    <Link to={to} aria-label={`${settings.shopName} — accueil`} className={cn("inline-flex", className)}>
      {inner}
    </Link>
  );
}
