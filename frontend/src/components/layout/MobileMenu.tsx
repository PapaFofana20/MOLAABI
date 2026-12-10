import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { navLinks } from "@/locales/fr";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/helpers";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { pathname } = useLocation();
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useFocusTrap(open, panelRef, onClose);

  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 animate-fade-in bg-brown/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm animate-slide-in flex-col overflow-y-auto bg-brown"
      >
        <div className="flex items-center justify-between border-b border-gold/30 px-6 py-5">
          <Logo tone="light" size="lg" to={null} />
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="flex size-10 items-center justify-center text-ivory">
            <Icon name="close" className="text-[26px]" />
          </button>
        </div>

        <nav aria-label="Menu mobile" className="flex flex-col px-6 py-6">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === ROUTES.home}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between border-b border-gold/20 py-4 font-serif text-3xl",
                  isActive ? "text-gold-deep" : "text-ivory",
                )
              }
            >
              {l.label}
              <Icon name="arrow_forward" className="text-[20px] text-gold" />
            </NavLink>
          ))}
        </nav>


      </aside>
    </div>,
    document.body,
  );
}
