import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { cn } from "@/utils/cn";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/helpers";
import { Icon } from "./Icon";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Style serif (boutique) ou sans-serif (administration) */
  tone?: "public" | "admin";
}

const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

export function Modal({ open, onClose, title, description, children, footer, size = "md", tone = "public" }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // Verrou de scroll uniquement : Échap et le piège de focus sont gérés par
  // `useFocusTrap`, qui restitue aussi le focus au déclencheur.
  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, [open]);

  useFocusTrap(open, dialogRef, onClose);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-brown/55 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92vh] w-full animate-pop flex-col overflow-hidden bg-ivory shadow-lift",
          tone === "admin" ? "rounded-t-[2rem] font-admin sm:rounded-[2rem]" : "rounded-t-2xl sm:rounded-sm",
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gold/30 px-6 py-5 sm:px-8">
          <div>
            <h2 id={titleId} className={cn("text-brown", tone === "admin" ? "text-xl font-bold" : "font-serif text-3xl")}>
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-brown/70">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-full text-brown transition-colors hover:bg-champagne"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-6 text-[15px] leading-relaxed text-brown/85 sm:px-8">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-3 border-t border-gold/30 bg-champagne/40 px-6 py-4 sm:flex-row sm:justify-end sm:px-8">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
