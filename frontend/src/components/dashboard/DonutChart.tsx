import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import type { DistributionSlice } from "@/types/dashboard";
import { PALETTE } from "@/utils/palette";

const COLORS = [PALETTE.goldDeep, PALETTE.brown, PALETTE.gold, PALETTE.champagne];

interface DonutChartProps {
  data: DistributionSlice[];
  centerLabel: string;
  centerValue: string;
}

export function DonutChart({ data, centerLabel, centerValue }: DonutChartProps) {
  const hasData = data.some((d) => d.value > 0);
  const safe = hasData ? data : [{ name: "Aucune donnée", value: 1 }];
  return (
    <div>
      <div className="relative mx-auto h-[190px] w-[190px]" role="img" aria-label={`Répartition : ${data.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={safe} dataKey="value" innerRadius={66} outerRadius={92} paddingAngle={hasData ? 3 : 0} cornerRadius={8} stroke={PALETTE.ivory} strokeWidth={2} startAngle={90} endAngle={-270}>
              {safe.map((_, i) => (
                <Cell key={i} fill={hasData ? COLORS[i % COLORS.length] : PALETTE.champagne} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight text-brown">{centerValue}</span>
          <span className="text-xs text-brown/60">{centerLabel}</span>
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5">
        {data.map((d, i) => (
          <li key={`${d.name}-${i}`} className="flex min-w-0 items-center gap-2 text-[13px]">
            <span className="size-3 shrink-0 rounded-full border border-gold/40" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="truncate text-brown/75">{d.name}</span>
            <span className="ml-auto font-bold text-brown">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
