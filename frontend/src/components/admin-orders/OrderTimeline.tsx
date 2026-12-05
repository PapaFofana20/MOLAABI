import { Icon } from "@/components/ui/Icon";
import type { OrderHistoryEntry } from "@/types/order";
import { cn } from "@/utils/cn";
import { ORDER_STATUS_ICONS, ORDER_STATUS_LABELS } from "@/utils/constants";
import { formatDateTime } from "@/utils/formatDate";

export function OrderTimeline({ history }: { history: OrderHistoryEntry[] }) {
  return (
    <ol className="relative space-y-6">
      <span className="absolute bottom-2 left-[19px] top-2 w-px bg-gold/50" aria-hidden="true" />
      {[...history].reverse().map((h, i) => (
        <li key={`${h.status}-${h.at}`} className="relative flex items-start gap-4">
          <span
            className={cn(
              "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border",
              i === 0 ? "border-gold-deep bg-gold-deep text-ivory" : "border-gold/60 bg-ivory text-gold-deep",
            )}
          >
            <Icon name={ORDER_STATUS_ICONS[h.status]} className="text-[20px]" />
          </span>
          <div className="pt-1.5">
            <p className="text-sm font-bold">{ORDER_STATUS_LABELS[h.status]}</p>
            <p className="text-xs text-brown/60">{formatDateTime(h.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
