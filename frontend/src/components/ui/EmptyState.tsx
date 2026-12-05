import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: "public" | "admin";
  className?: string;
}

export function EmptyState({ icon = "search_off", title, description, action, tone = "public", className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-16 text-center", className)}>
      <div className="mb-6 flex size-20 items-center justify-center rounded-full border border-gold/50 bg-champagne/70">
        <Icon name={icon} className="text-[34px] text-gold-deep" />
      </div>
      <h3 className={cn("text-brown", tone === "public" ? "font-serif text-3xl" : "text-lg font-bold")}>{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-brown/70">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
