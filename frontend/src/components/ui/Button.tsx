import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

export type ButtonVariant = "primary" | "dark" | "secondary" | "light" | "outlineLight" | "soft" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** square = boutique publique · pill = administration */
  shape?: "square" | "pill";
  icon?: string;
  iconRight?: string;
  loading?: boolean;
  fullWidth?: boolean;
  to?: string;
  /** Lien externe (ex. wa.me) : rendu en `<a target="_blank">` plutôt qu'un bouton. */
  href?: string;
  children?: ReactNode;
}

const variants: Record<ButtonVariant, string> = {
  primary: "bg-gold-deep text-ivory hover:bg-brown border border-transparent",
  dark: "bg-brown text-ivory hover:bg-gold-deep border border-transparent",
  secondary: "border border-brown/80 text-brown hover:bg-brown hover:text-ivory",
  light: "bg-ivory text-brown hover:bg-gold border border-transparent",
  outlineLight: "border border-ivory/60 text-ivory hover:bg-ivory hover:text-brown",
  soft: "bg-champagne text-brown hover:bg-gold/50 border border-transparent",
  ghost: "text-brown hover:bg-brown/8 border border-transparent",
};

const sizes: Record<ButtonSize, string> = {
  sm: "px-4 py-2.5 text-xs gap-1.5",
  md: "px-7 py-3.5 text-[13px] gap-2",
  lg: "px-9 py-4 text-[13px] gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  shape = "square",
  icon,
  iconRight,
  loading,
  fullWidth,
  to,
  href,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  const classes = cn(
    "inline-flex items-center justify-center font-medium transition-colors duration-300 select-none whitespace-nowrap",
    "disabled:opacity-50 disabled:pointer-events-none",
    shape === "square" ? "rounded-none uppercase tracking-[0.14em]" : "rounded-full tracking-normal font-semibold",
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className,
  );
  const iconSize = size === "sm" ? "text-[18px]" : "text-[20px]";
  const content = (
    <>
      {loading ? <Icon name="progress_activity" className={cn(iconSize, "animate-spin")} /> : icon && <Icon name={icon} className={iconSize} />}
      {children}
      {iconRight && !loading && <Icon name={iconRight} className={iconSize} />}
    </>
  );

  if (to && !disabled) {
    return (
      <Link to={to} className={classes} onClick={rest.onClick as never}>
        {content}
      </Link>
    );
  }
  if (href && !disabled) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        onClick={rest.onClick as never}
      >
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}
