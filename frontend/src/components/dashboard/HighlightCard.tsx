import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { ROUTES } from "@/utils/constants";

interface HighlightCardProps {
  pendingOrders: number;
  outOfStock: number;
  lowStock: number;
  monthRevenueDelta: number;
}

/** Carte or profond — équivalent de la carte « Rewards » de la référence. */
export function HighlightCard({ pendingOrders, outOfStock, lowStock, monthRevenueDelta }: HighlightCardProps) {
  return (
    <section className="relative flex flex-col overflow-hidden rounded-[1.75rem] bg-gold-deep p-6 text-ivory shadow-card sm:p-8" aria-label="À traiter">
      <Icon name="auto_awesome" filled weight={200} className="pointer-events-none absolute -right-8 -top-8 text-[220px] text-ivory/10" />
      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full bg-brown py-1.5 pl-4 pr-1.5 text-xs font-bold uppercase tracking-widest">
          À traiter
          <span className="flex size-7 items-center justify-center rounded-full bg-gold text-brown">
            <Icon name="priority_high" className="text-[16px]" />
          </span>
        </span>
      </div>
      <p className="relative mt-8 text-sm text-ivory/80">Commandes en attente</p>
      <div className="relative mt-1 flex flex-wrap items-center gap-3">
        <p className="text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">{pendingOrders}</p>
        <span className="rounded-full bg-ivory px-3 py-1 text-xs font-bold text-brown">
          {monthRevenueDelta >= 0 ? "+" : ""}{monthRevenueDelta}% ce mois
        </span>
      </div>
      <div className="relative mt-auto grid grid-cols-2 gap-3 pt-8">
        <Link to={ROUTES.admin.inventory} className="rounded-2xl bg-ivory/15 p-4 transition-colors hover:bg-ivory/25">
          <p className="text-xs text-ivory/80">En rupture</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold"><Icon name="production_quantity_limits" className="text-[22px]" />{outOfStock}</p>
        </Link>
        <Link to={ROUTES.admin.inventory} className="rounded-2xl bg-ivory/15 p-4 transition-colors hover:bg-ivory/25">
          <p className="text-xs text-ivory/80">Stock faible</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold"><Icon name="warning" className="text-[22px]" />{lowStock}</p>
        </Link>
      </div>
    </section>
  );
}
