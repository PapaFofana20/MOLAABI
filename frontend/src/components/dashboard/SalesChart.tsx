import { useId } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SalesPoint } from "@/types/dashboard";
import { PALETTE } from "@/utils/palette";
import { formatCompact } from "@/utils/formatCurrency";
import { ChartTooltip } from "./ChartTooltip";

interface SalesChartProps {
  data: SalesPoint[];
  metric?: "revenue" | "orders";
  variant?: "area" | "bar";
  height?: number;
}

export function SalesChart({ data, metric = "revenue", variant = "area", height = 260 }: SalesChartProps) {
  // Identifiant unique : deux graphiques en aire sur la même page ne doivent
  // pas partager le même dégradé SVG.
  const gradientId = `goldFill-${useId().replace(/:/g, "")}`;
  const axis = { fill: PALETTE.brown, fillOpacity: 0.55, fontSize: 12, fontFamily: "Manrope, sans-serif" };
  const yTick = (v: number) => (metric === "revenue" ? formatCompact(v) : String(v));

  return (
    <div style={{ height }} role="img" aria-label={metric === "revenue" ? "Évolution du chiffre d'affaires" : "Évolution du nombre de commandes"}>
      <ResponsiveContainer width="100%" height="100%">
        {variant === "area" ? (
          <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={PALETTE.gold} stopOpacity={0.6} />
                <stop offset="100%" stopColor={PALETTE.gold} stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={PALETTE.gold} strokeOpacity={0.25} strokeDasharray="4 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} interval="preserveStartEnd" />
            <YAxis tickLine={false} axisLine={false} tick={axis} tickFormatter={yTick} width={52} />
            <Tooltip content={<ChartTooltip metric={metric} />} cursor={{ stroke: PALETTE.goldDeep, strokeOpacity: 0.4, strokeDasharray: "3 4" }} />
            <Area
              type="monotone"
              dataKey={metric}
              stroke={PALETTE.goldDeep}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 6, fill: PALETTE.brown, stroke: PALETTE.ivory, strokeWidth: 2 }}
            />
          </AreaChart>
        ) : (
          <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={PALETTE.gold} strokeOpacity={0.25} strokeDasharray="4 6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} interval="preserveStartEnd" />
            <YAxis tickLine={false} axisLine={false} tick={axis} tickFormatter={yTick} width={52} allowDecimals={false} />
            <Tooltip content={<ChartTooltip metric={metric} />} cursor={{ fill: PALETTE.champagne, fillOpacity: 0.55 }} />
            <Bar dataKey={metric} fill={PALETTE.goldDeep} radius={[10, 10, 10, 10]} maxBarSize={28} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
