import { Pill, type PillTone } from "@/components/ui/Pill";
import type { ProductStatus } from "@/types/product";
import { PRODUCT_STATUS_LABELS } from "@/utils/constants";

const config: Record<ProductStatus, { tone: PillTone; icon: string }> = {
  published: { tone: "solid", icon: "visibility" },
  draft: { tone: "soft", icon: "edit_note" },
  archived: { tone: "muted", icon: "inventory" },
};

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const c = config[status];
  return <Pill label={PRODUCT_STATUS_LABELS[status]} tone={c.tone} icon={c.icon} />;
}
