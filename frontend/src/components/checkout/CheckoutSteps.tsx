import { cn } from "@/utils/cn";

const steps = ["Panier", "Informations", "Confirmation"];

export function CheckoutSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="mt-8 flex items-center gap-3 text-xs uppercase tracking-[0.18em]" aria-label="Étapes de commande">
      {steps.map((label, i) => (
        <li key={label} className="flex items-center gap-3" aria-current={i === current ? "step" : undefined}>
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-full border text-[11px]",
              i <= current ? "border-gold-deep bg-gold-deep text-ivory" : "border-gold text-brown/60",
            )}
          >
            {i + 1}
          </span>
          <span className={cn("hidden sm:inline", i === current ? "text-brown" : "text-brown/55")}>{label}</span>
          {i < steps.length - 1 && <span className="h-px w-6 bg-gold sm:w-10" />}
        </li>
      ))}
    </ol>
  );
}
