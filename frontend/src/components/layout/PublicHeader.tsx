import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { useCart } from "@/hooks/useCart";
import { navLinks } from "@/locales/fr";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { MobileMenu } from "./MobileMenu";
import { SearchOverlay } from "./SearchOverlay";

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-50 border-b border-gold/25 bg-ivory/92 backdrop-blur-md">
      <Container className="grid h-[72px] grid-cols-[1fr_auto_1fr] items-center sm:h-[88px]">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
            className="-ml-2 flex size-11 items-center justify-center text-brown transition-colors hover:text-gold-deep xl:hidden"
          >
            <Icon name="menu" className="text-[26px]" />
          </button>
          <nav aria-label="Navigation principale" className="hidden items-center gap-10 xl:flex">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === ROUTES.home}
                className={({ isActive }) =>
                  cn(
                    "relative py-2 text-[13px] font-normal tracking-[0.08em] text-brown transition-colors hover:text-gold-deep",
                    "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-gold-deep after:transition-transform after:duration-300",
                    isActive ? "after:scale-x-100 text-gold-deep" : "after:scale-x-0 hover:after:scale-x-100",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Logo un peu plus compact, à l'échelle de la nouvelle hauteur. */}
        <Logo size="sm" className="[&>img]:h-14 sm:[&>img]:h-16" />

        <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Rechercher un produit"
            className="flex size-10 items-center justify-center text-brown transition-colors hover:text-gold-deep"
          >
            <Icon name="search" className="text-[22px]" />
          </button>
          <Link
            to={ROUTES.cart}
            aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}
            className="relative flex h-10 items-center gap-1.5 pl-2 pr-1 text-brown transition-colors hover:text-gold-deep sm:pl-2.5"
          >
            <Icon name="shopping_bag" className="text-[22px]" />
            <span
              className={cn(
                "flex size-[16px] items-center justify-center rounded-full text-[9px] font-semibold",
                count > 0 ? "bg-gold-deep text-ivory" : "bg-champagne text-brown/70",
              )}
            >
              {count}
            </span>
          </Link>
        </div>
      </Container>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
