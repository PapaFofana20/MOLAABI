import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  align?: "center" | "left";
  tone?: "light" | "dark";
  as?: "h1" | "h2";
  inverse?: boolean;
  className?: string;
}

/** Titre éditorial : surtitre encadré de filets + grand titre serif. */
export function SectionHeading({ eyebrow, title, description, align = "center", tone = "light", as: Tag = "h2", inverse, className }: SectionHeadingProps) {
  const dark = tone === "dark";
  return (
    <div className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-left", className)}>
      {!inverse && eyebrow && (
        <div className={cn("mb-4 flex items-center gap-4", align === "center" ? "justify-center" : "justify-start")}>
          <span className={cn("h-px w-10 sm:w-16", dark ? "bg-gold" : "bg-gold-deep/60")} />
          <span className={cn("text-[11px] font-medium uppercase tracking-[0.3em]", dark ? "text-gold" : "text-gold-deep")}>{eyebrow}</span>
          {align === "center" && <span className={cn("h-px w-10 sm:w-16", dark ? "bg-gold" : "bg-gold-deep/60")} />}
        </div>
      )}
      <Tag className={cn("font-serif text-4xl font-normal leading-[1.08] sm:text-5xl lg:text-[3.5rem]", dark ? "text-ivory" : "text-brown")}>
        {title}
      </Tag>
      {inverse && eyebrow && (
        <div className={cn("mt-4 flex items-center gap-4", align === "center" ? "justify-center" : "justify-start")}>
          <span className={cn("h-px w-10 sm:w-16", dark ? "bg-gold" : "bg-gold-deep/60")} />
          <span className={cn("text-[11px] font-medium uppercase tracking-[0.3em]", dark ? "text-gold" : "text-gold-deep")}>{eyebrow}</span>
          {align === "center" && <span className={cn("h-px w-10 sm:w-16", dark ? "bg-gold" : "bg-gold-deep/60")} />}
        </div>
      )}
      {description && (
        <p className={cn("mt-5 text-base leading-relaxed sm:text-lg", dark ? "text-ivory/75" : "text-brown/75")}>{description}</p>
      )}
    </div>
  );
}
