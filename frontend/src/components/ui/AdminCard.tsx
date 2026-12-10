import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface AdminCardProps {
  title?: string;
  subtitle?: string;
  icon?: string;
  action?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
  as?: "section" | "div";
}

import { Icon } from "./Icon";

/** Carte lumineuse aux coins très arrondis, surface principale de l'administration. */
export function AdminCard({ title, subtitle, icon, action, className, bodyClassName, children, as: Tag = "section" }: AdminCardProps) {
  return (
    <Tag className={cn("min-w-0 rounded-[1.75rem] border border-gold/25 bg-ivory p-5 shadow-card sm:p-7", className)}>
      {(title || action) && (
        <header className="mb-5 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {icon && (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-champagne/60 text-gold-deep">
                <Icon name={icon} className="text-[22px]" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="truncate text-[17px] font-bold text-brown">{title}</h2>}
              {subtitle && <p className="truncate text-[13px] text-brown/60">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}
