const numberFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** Formate un montant en FCFA : 58000 → "58 000 FCFA" */
export function formatCurrency(amount: number): string {
  return `${numberFormatter.format(Math.round(amount)).replace(/[\u202f\u00a0]/g, " ")} FCFA`;
}

/** Version compacte pour axes de graphiques : 1250000 → "1,3 M" */
export function formatCompact(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1).replace(".", ",")} M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)} k`;
  return String(amount);
}
