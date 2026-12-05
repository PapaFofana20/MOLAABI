import { Icon } from "@/components/ui/Icon";
import type { PaymentMethod } from "@/types/order";
import { cn } from "@/utils/cn";
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS } from "@/utils/constants";

const descriptions: Record<PaymentMethod, string> = {
  wave: "Paiement mobile instantané et sans frais.",
  orange_money: "Réglez depuis votre compte Orange Money.",
  cash_on_delivery: "Payez en espèces à la réception de votre colis.",
};

interface PaymentMethodPickerProps {
  value: PaymentMethod;
  available: PaymentMethod[];
  onChange: (method: PaymentMethod) => void;
}

export function PaymentMethodPicker({ value, available, onChange }: PaymentMethodPickerProps) {
  return (
    <div role="radiogroup" aria-label="Moyen de paiement" className="grid gap-3 sm:grid-cols-3">
      {available.map((method) => {
        const active = value === method;
        return (
          <button
            key={method}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(method)}
            className={cn(
              "relative flex flex-col items-start gap-3 border p-5 text-left transition-all duration-300",
              active ? "border-gold-deep bg-champagne shadow-soft" : "border-gold/50 bg-ivory hover:border-gold-deep/70 hover:bg-champagne/40",
            )}
          >
            <span className={cn("flex size-11 items-center justify-center rounded-full", active ? "bg-gold-deep text-ivory" : "bg-champagne text-gold-deep")}>
              <Icon name={PAYMENT_METHOD_ICONS[method]} className="text-[22px]" />
            </span>
            <span>
              <span className="block font-serif text-xl text-brown">{PAYMENT_METHOD_LABELS[method]}</span>
              <span className="mt-1 block text-[13px] leading-snug text-brown/65">{descriptions[method]}</span>
            </span>
            <Icon
              name={active ? "check_circle" : "radio_button_unchecked"}
              filled={active}
              className={cn("absolute right-4 top-4 text-[22px]", active ? "text-gold-deep" : "text-gold")}
            />
          </button>
        );
      })}
    </div>
  );
}
