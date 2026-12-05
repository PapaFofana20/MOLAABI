import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { useProducts } from "@/hooks/useProducts";
import { useSettings } from "@/hooks/useSettings";
import { navLinks } from "@/locales/fr";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const { categories } = useProducts();

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 animate-fade-in bg-brown/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm animate-slide-in flex-col overflow-y-auto bg-ivory"
      >
        <div className="flex items-center justify-between border-b border-gold/30 px-6 py-5">
          <Logo to={null} />
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="flex size-10 items-center justify-center text-brown">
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
                  isActive ? "text-gold-deep" : "text-brown",
                )
              }
            >
              {l.label}
              <Icon name="arrow_forward" className="text-[20px] text-gold" />
            </NavLink>
          ))}
        </nav>

        <div className="px-6 pb-6">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.25em] text-gold-deep">Nos univers</p>
          <ul className="grid grid-cols-1 gap-1">
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`${ROUTES.shop}?categorie=${c.id}`} className="block py-1.5 text-[15px] text-brown/80 hover:text-gold-deep">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto bg-brown px-6 py-6 text-ivory">
          <p className="text-sm text-ivory/80">{settings.phone}</p>
          <p className="text-sm text-ivory/80">{settings.email}</p>
          <div className="mt-4 flex gap-3 text-gold">
            <a href={settings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><SocialIcon network="instagram" /></a>
            <a href={settings.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><SocialIcon network="facebook" /></a>
            <a href={settings.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><SocialIcon network="tiktok" /></a>
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
