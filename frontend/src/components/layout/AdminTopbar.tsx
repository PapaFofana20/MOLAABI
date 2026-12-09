import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { useOrders } from "@/hooks/useOrders";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

const navItems = [
  { label: "Tableau de bord", to: ROUTES.admin.dashboard, end: true },
  { label: "Produits", to: ROUTES.admin.products },
  { label: "Catégories", to: ROUTES.admin.categories },
  { label: "Commandes", to: ROUTES.admin.orders },
  { label: "Clients", to: ROUTES.admin.customers },
  { label: "Stocks", to: ROUTES.admin.inventory },
  { label: "Statistiques", to: ROUTES.admin.analytics },
  { label: "Paramètres", to: ROUTES.admin.settings },
  { label: "Administrateurs", to: ROUTES.admin.administrateurs },
];

export function AdminTopbar({ onMenu }: { onMenu: () => void }) {
  const { orders } = useOrders();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const pending = orders.filter((o) => o.status === "new" || o.status === "pending").length;

  const handleLogout = () => {
    logout();
    navigate(ROUTES.admin.login, { replace: true });
  };

  const openConfirmLogout = () => {
    setConfirmLogout(true);
  };

  const closeConfirmLogout = () => {
    setConfirmLogout(false);
  };

  return (
    <>
      <header className="px-4 py-5 sm:px-8 sm:py-6">
        {/* Trois colonnes de largeur égale autour du logo : celui-ci reste
            parfaitement centré, quelle que soit la largeur des blocs latéraux.
            Les notifications prennent la place qu'occupait le logo, à gauche. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onMenu}
              aria-label="Ouvrir la navigation"
              className="flex size-12 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-ivory text-brown lg:hidden"
            >
              <Icon name="menu" />
            </button>
            {/* Compact sur mobile (pastille), pastille + compteur dès sm pour
                ne jamais déséquilibrer le centrage du logo. */}
            <Link
              to={`${ROUTES.admin.orders}`}
              aria-label={`${pending} commande(s) à traiter`}
              className="relative flex size-12 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-ivory text-brown transition-colors hover:bg-champagne sm:w-auto sm:gap-2 sm:px-4"
            >
              <Icon name="notifications" />
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold-deep sm:hidden" aria-hidden="true" />
              <span className="hidden rounded-full bg-gold-deep px-2 py-0.5 text-xs font-bold text-ivory sm:inline">{pending}</span>
            </Link>
          </div>

          <Logo to={ROUTES.admin.dashboard} className="justify-self-center" />

          <div className="flex items-center justify-end gap-2.5">
            <Link
              to={ROUTES.home}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Voir la boutique"
              className="hidden size-12 items-center justify-center rounded-full border border-gold/30 bg-ivory text-brown transition-colors hover:bg-champagne sm:flex"
            >
              <Icon name="storefront" />
            </Link>
            <button
              type="button"
              onClick={openConfirmLogout}
              aria-label="Déconnexion"
              className="flex size-12 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-ivory text-brown transition-colors hover:bg-champagne"
            >
              <Icon name="logout" className="text-[18px]" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Navigation administration"
          className="mt-5 hidden items-center gap-2 overflow-x-auto border-y border-gold/20 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex lg:justify-center"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  isActive ? "bg-gold text-brown shadow-soft" : "text-brown/70 hover:bg-ivory/80 hover:text-brown",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Pop-up de confirmation de déconnexion */}
      {confirmLogout && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown/90 backdrop-blur-sm"
          onClick={closeConfirmLogout}
        >
          <div
            className="bg-ivory rounded-3xl p-8 w-full max-w-md shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-2 font-serif text-2xl text-brown">Déconnexion</h2>
            <p className="mb-8 text-[13px] text-brown/70">
              Voulez-vous vraiment vous déconnecter du tableau de bord ?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={closeConfirmLogout}
                className="flex-1 py-3 rounded-xl border border-gold/30 bg-ivory text-brown text-sm font-semibold hover:bg-champagne transition-colors"
              >
                Non
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-3 rounded-xl border border-brown bg-brown text-ivory text-sm font-semibold hover:bg-gold-deep hover:border-gold-deep transition-colors"
              >
                Oui
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
