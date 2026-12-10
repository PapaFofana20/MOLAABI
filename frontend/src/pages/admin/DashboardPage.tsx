import { useState } from "react";
import { Link } from "react-router-dom";
import { DonutChart } from "@/components/dashboard/DonutChart";
import { TransactionsCard } from "@/components/dashboard/TransactionsCard";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { monthlyRevenueTarget, salesPeriodOptions } from "@/data/dashboard";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useAuth } from "@/hooks/useAuth";
import type { SalesPeriod } from "@/types/dashboard";
import { ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";

export default function DashboardPage() {
  const [period, setPeriod] = useState<SalesPeriod>("months");
  const { session } = useAuth();
  const a = useAnalytics(period);
  const o = a.overview;
  // Le prénom affiché vient de la session réelle : l'accueil disait
  // « Bonjour, Aminata » à n'importe quel administrateur connecté.
  const displayName = session?.name?.trim() || "Administrateur";
  const target = Math.min(100, Math.round((o.monthRevenue / monthlyRevenueTarget) * 100));
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <PageHeader
        title="Vue d'ensemble"
        description="L'activité de votre maison en un coup d'œil."
      />

      <section
        aria-label="Accueil administrateur"
        className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-gold/25 bg-ivory px-6 py-5 shadow-card sm:px-8"
      >
        <div className="flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gold text-lg font-bold text-brown">
            {displayName.charAt(0)}
          </div>
          <div>
            <p className="text-xl font-bold text-brown sm:text-2xl">Bonjour, {displayName}</p>
            <p className="text-sm capitalize text-brown/60">{today}</p>
          </div>
        </div>
        <span className="rounded-full bg-champagne px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-brown/75">
          Espace administrateur
        </span>
      </section>

      {/* Rangée supérieure : 2 cartes asymétriques (7 / 5) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Carte principale : Chiffre d'affaires */}
        <section
          aria-label="Chiffre d'affaires"
          className="flex flex-col justify-between rounded-[2rem] border border-gold/25 bg-ivory p-6 shadow-card sm:p-8 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <SegmentedControl label="Période" options={salesPeriodOptions} value={period} onChange={setPeriod} />
            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brown/50">Panier moyen</p>
              <p className="text-sm font-bold tabular-nums text-brown">{formatCurrency(o.averageBasket)}</p>
            </div>
          </div>

          <div className="my-8">
            <p className="text-sm font-medium text-brown/60">Chiffre d'affaires total</p>
            <p className="mt-2 text-4xl font-extrabold leading-none tracking-tight tabular-nums text-brown sm:text-5xl">
              {formatCurrency(o.totalRevenue)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button to={ROUTES.admin.newProduct} variant="dark" shape="pill" icon="add">
              Nouveau produit
            </Button>
            <Button to={ROUTES.admin.orders} variant="secondary" shape="pill" icon="receipt_long">
              Voir les commandes
            </Button>
            <Link
              to={ROUTES.admin.analytics}
              aria-label="Statistiques détaillées"
              className="ml-auto flex size-12 items-center justify-center rounded-full bg-gold text-brown transition-transform hover:scale-105"
            >
              <Icon name="north_east" className="text-[22px]" />
            </Link>
          </div>
        </section>

        {/* Carte accent dorée : Priorité & indicateurs clés */}
        <section
          aria-label="Priorités du mois"
          className="relative flex flex-col justify-between overflow-hidden rounded-[2rem] bg-gold p-6 text-brown shadow-card sm:p-8 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brown px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-ivory">
              <Icon name="bolt" className="text-[14px] text-gold" />
              Priorité
            </span>
            <Link
              to={ROUTES.admin.orders}
              aria-label="Gérer les commandes"
              className="flex size-9 items-center justify-center rounded-full bg-brown/10 text-brown transition-colors hover:bg-brown/20"
            >
              <Icon name="more_horiz" className="text-[20px]" />
            </Link>
          </div>

          <div className="my-7">
            <p className="text-sm font-medium text-brown/75">Revenus du mois</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="text-3xl font-extrabold leading-none tracking-tight tabular-nums sm:text-4xl">
                {formatCurrency(o.monthRevenue)}
              </p>
              <span className="rounded-full bg-ivory/90 px-3 py-1 text-xs font-bold text-brown">
                {o.monthRevenueDelta >= 0 ? "+" : ""}{o.monthRevenueDelta}% ce mois
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to={ROUTES.admin.orders}
              className="rounded-2xl bg-ivory/35 p-4 transition-colors hover:bg-ivory/50"
            >
              <p className="text-xs font-medium text-brown/75">À traiter</p>
              <p className="mt-1 flex items-center gap-2 text-lg font-extrabold tabular-nums">
                <Icon name="pending_actions" className="text-[18px]" />
                {o.pendingOrders}
              </p>
            </Link>
            <Link
              to={ROUTES.admin.customers}
              className="rounded-2xl bg-ivory/35 p-4 transition-colors hover:bg-ivory/50"
            >
              <p className="text-xs font-medium text-brown/75">Clients</p>
              <p className="mt-1 flex items-center gap-2 text-lg font-extrabold tabular-nums">
                <Icon name="group" className="text-[18px]" />
                {o.customersCount}
              </p>
            </Link>
          </div>
        </section>
      </div>

      {/* Rangée inférieure : 3 cartes égales */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <AdminCard title="Répartition" subtitle="Commandes par statut" icon="donut_large" className="rounded-[2rem]">
          <DonutChart data={a.statusDistribution} centerValue={String(o.ordersCount)} centerLabel="commandes" />
        </AdminCard>

        <AdminCard
          title="Objectif mensuel"
          subtitle={`Cible : ${formatCurrency(monthlyRevenueTarget)}`}
          icon="flag"
          className="rounded-[2rem]"
        >
          <div className="mt-2">
            <p className="text-3xl font-extrabold tracking-tight tabular-nums text-brown">
              {formatCurrency(o.monthRevenue)}
            </p>
            <p className="mt-1 text-xs font-semibold text-gold-deep">
              {o.monthRevenueDelta >= 0 ? "+" : ""}{o.monthRevenueDelta}% vs mois dernier
            </p>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-brown/70">
                <span>Progression</span>
                <span className="rounded-full bg-brown px-2.5 py-0.5 text-[11px] font-bold text-ivory">{target}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-champagne">
                <div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${target}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-gold/20 pt-4 text-xs">
              <div>
                <p className="text-brown/60">Produits actifs</p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-brown">{o.productsCount}</p>
              </div>
              <div>
                <p className="text-brown/60">Ruptures / Faible</p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-brown">{o.outOfStock} / {o.lowStock}</p>
              </div>
            </div>
          </div>
        </AdminCard>

        <TransactionsCard transactions={a.transactions} />
      </div>
    </>
  );
}
