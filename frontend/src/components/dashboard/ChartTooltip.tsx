import { formatCurrency } from "@/utils/formatCurrency";

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string; name?: string | number }>;
  label?: string | number;
  metric?: "revenue" | "orders";
}

/** Infobulle des graphiques : brun profond / ivoire / or doux. */
export function ChartTooltip({ active, payload, label, metric = "revenue" }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0].value ?? 0);
  return (
    <div className="rounded-2xl border border-gold/40 bg-brown px-4 py-2.5 font-admin text-ivory shadow-lift">
      {label !== undefined && <p className="text-[11px] uppercase tracking-wider text-gold">{label}</p>}
      <p className="text-sm font-bold">{metric === "revenue" ? formatCurrency(value) : `${value} commande${value > 1 ? "s" : ""}`}</p>
    </div>
  );
}
