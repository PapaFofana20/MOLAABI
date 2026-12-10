import { Link, NavLink, useNavigate } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";
import { useOrders } from "@/hooks/useOrders";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { isPendingOrder } from "@/utils/orderStatus";

const items = [
  { label: "Tableau de bord", icon: "dashboard", to: ROUTES.admin.dashboard, end: true },
  { label: "Produits", icon: "inventory_2", to: ROUTES.admin.products },
  { label: "Catégories", icon: "category", to: ROUTES.admin.categories },
  { label: "Commandes", icon: "receipt_long", to: ROUTES.admin.orders, badge: true },
  { label: "Clients", icon: "group", to: ROUTES.admin.customers },
  { label: "Stocks", icon: "warehouse", to: ROUTES.admin.inventory },
  { label: "Statistiques", icon: "monitoring", to: ROUTES.admin.analytics },
  { label: "Paramètres", icon: "settings", to: ROUTES.admin.settings },
  { label: "Administrateurs", icon: "person_add", to: ROUTES.admin.administrateurs },
];

interface AdminSidebarProps {
  onNavigate?: () => void;
  className?: string;
}

export function AdminSidebar({ onNavigate, className }: AdminSidebarProps) {
  const { logout } = useAuth();
  const { orders } = useOrders();
  const navigate = useNavigate();
  // Même définition que la barre supérieure et les statistiques.
  const pending = orders.filter((o) => isPendingOrder(o.status)).length;

  return (
    <div className={cn("flex h-full flex-col rounded-[2rem] border border-gold/25 bg-ivory p-5 shadow-card", className)}>
      <div className="px-2 pb-6 pt-3">
        <div className="lg:hidden lg:group-hover/sidebar:block">
          <Logo to={null} />
          <p className="mt-3 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-brown/50">Espace administrateur</p>
        </div>
      </div>

      <nav aria-label="Navigation administration" className="flex-1 space-y-1.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold transition-all lg:justify-center lg:px-0 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-4",
                isActive ? "bg-gold-deep text-ivory shadow-soft" : "text-brown/75 hover:bg-champagne hover:text-brown",
              )
            }
          >
            <Icon name={item.icon} className="shrink-0 text-[22px]" />
            <span className="flex-1 whitespace-nowrap lg:hidden lg:group-hover/sidebar:inline">{item.label}</span>
            {item.badge && pending > 0 && (
              <span className="flex min-w-6 items-center justify-center rounded-full bg-brown px-1.5 py-0.5 text-[11px] font-bold text-ivory lg:hidden lg:group-hover/sidebar:flex">{pending}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 space-y-1.5 border-t border-gold/25 pt-4">
        <Link to={ROUTES.home} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold text-brown/75 transition-colors hover:bg-champagne hover:text-brown lg:justify-center lg:px-0 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-4">
          <Icon name="storefront" className="shrink-0 text-[22px]" />
          <span className="whitespace-nowrap lg:hidden lg:group-hover/sidebar:inline">Voir la boutique</span>
          <Icon name="north_east" className="ml-auto text-[16px] text-gold-deep lg:hidden lg:group-hover/sidebar:inline" />
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate(ROUTES.admin.login, { replace: true });
          }}
          className="flex w-full items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold text-brown/75 transition-colors hover:bg-champagne hover:text-brown lg:justify-center lg:px-0 lg:group-hover/sidebar:justify-start lg:group-hover/sidebar:px-4"
        >
          <Icon name="logout" className="shrink-0 text-[22px]" />
          <span className="whitespace-nowrap lg:hidden lg:group-hover/sidebar:inline">Déconnexion</span>
        </button>
      </div>
    </div>
  );
}
