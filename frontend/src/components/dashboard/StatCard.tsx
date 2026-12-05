import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/utils/cn";

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  hint?: string;
  delta?: number;
  tone?: "light" | "gold" | "dark";
  to?: string;
}

const tones = {
  light: { card: "bg-ivory border-gold/25 text-brown", icon: "bg-champagne text-gold-deep", muted: "text-brown/60" },
  gold: { card: "bg-gold-deep border-gold-deep text-ivory", icon: "bg-ivory/20 text-ivory", muted: "text-ivory/75" },
  dark: { card: "bg-brown border-brown text-ivory", icon: "bg-ivory/10 text-gold", muted: "text-ivory/65" },
};

export function StatCard({ icon, label, value, hint, delta, tone = "light", to }: StatCardProps) {
  const t = tones[tone];
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className={cn("flex size-11 items-center justify-center rounded-full", t.icon)}>
          <Icon name={icon} className="text-[22px]" />
        </span>
        {delta !== undefined && (
          <span className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold", tone === "light" ? "bg-gold/30 text-brown" : "bg-ivory/20 text-ivory")}>
            <Icon name={delta >= 0 ? "trending_up" : "trending_down"} className="text-[16px]" />
            {delta > 0 ? "+" : ""}
            {delta}%
          </span>
        )}
      </div>
      <p className={cn("mt-5 text-sm font-medium", t.muted)}>{label}</p>
      <p className="mt-1 text-[2rem] font-extrabold leading-none tracking-tight">{value}</p>
      {hint && <p className={cn("mt-2 text-xs", t.muted)}>{hint}</p>}
    </>
  );
  const cls = cn("block rounded-[1.75rem] border p-5 shadow-card transition-transform sm:p-6", t.card, to && "hover:-translate-y-0.5");
  return to ? (
    <Link to={to} className={cls}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
