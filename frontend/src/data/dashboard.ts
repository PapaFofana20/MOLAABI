import type { SalesPeriod } from "@/types/dashboard";

export const adminProfile = {
  name: "Aminata",
  role: "Propriétaire",
};

/** Objectif de chiffre d'affaires mensuel (FCFA) affiché sur le tableau de bord. */
export const monthlyRevenueTarget = 4_500_000;

export const salesPeriodOptions: { id: SalesPeriod; label: string }[] = [
  { id: "days", label: "14 jours" },
  { id: "weeks", label: "12 semaines" },
  { id: "months", label: "6 mois" },
];
