import type { DistributionSlice } from "@/types/dashboard";
import { formatCurrency } from "@/utils/formatCurrency";

export function CategoryBars({ data }: { data: DistributionSlice[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0) return <p className="py-8 text-center text-sm text-brown/60">Aucune donnée.</p>;
  return (
    <ul className="space-y-4">
      {data.map((d, i) => (
        <li key={`${d.name}-${i}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-bold">{d.name}</span>
            <span className="shrink-0 text-xs text-brown/65">
              {formatCurrency(d.value)} · <strong className="text-brown">{Math.round((d.value / total) * 100)}%</strong>
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-champagne" role="presentation">
            <div className="h-full rounded-full bg-gold-deep" style={{ width: `${(d.value / max) * 100}%`, opacity: Math.max(0.35, 1 - i * 0.1) }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
