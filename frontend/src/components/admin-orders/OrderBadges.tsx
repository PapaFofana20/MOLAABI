import { Pill, type PillTone } from "@/components/ui/Pill";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types/order";
import {
  ORDER_STATUS_ICONS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_ICONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_ICONS,
  PAYMENT_STATUS_LABELS,
} from "@/utils/constants";
import { Icon } from "@/components/ui/Icon";

const orderTones: Record<OrderStatus, PillTone> = {
  new: "solid",
  pending: "soft",
  confirmed: "gold",
  preparing: "outline",
  shipping: "dark",
  delivered: "gold",
  cancelled: "muted",
};

const paymentTones: Record<PaymentStatus, PillTone> = {
  paid: "gold",
  pending: "soft",
  failed: "muted",
  refunded: "outline",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Pill label={ORDER_STATUS_LABELS[status]} tone={orderTones[status]} icon={ORDER_STATUS_ICONS[status]} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Pill label={PAYMENT_STATUS_LABELS[status]} tone={paymentTones[status]} icon={PAYMENT_STATUS_ICONS[status]} />;
}

export function PaymentMethodLabel({ method }: { method: PaymentMethod }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Icon name={PAYMENT_METHOD_ICONS[method]} className="text-[18px] text-gold-deep" />
      {PAYMENT_METHOD_LABELS[method]}
    </span>
  );
}
