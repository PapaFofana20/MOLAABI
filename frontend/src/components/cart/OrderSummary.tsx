import type { ReactNode } from "react";
import { productFrame } from "@/components/products/productFrame";
import { Icon } from "@/components/ui/Icon";
import type { CartLine } from "@/hooks/useCart";
import { formatCurrency } from "@/utils/formatCurrency";

interface OrderSummaryProps {
  lines: CartLine[];
  subtotal: number;
  /**
   * Frais de livraison. `undefined` signifie « pas encore connu » (aucune zone
   * choisie) : la ligne Livraison et le total sont alors masqués, plutôt que
   * d'afficher un montant provisoire trompeur.
   */
  shipping?: number;
  total?: number;
  remainingForFreeShipping: number;
  showItems?: boolean;
  title?: string;
  children?: ReactNode;
}

export function OrderSummary({ lines, subtotal, shipping, total, remainingForFreeShipping, showItems, title = "Récapitulatif", children }: OrderSummaryProps) {
  const shippingKnown = typeof shipping === "number" && typeof total === "number";
  return (
    <aside className="border border-gold/40 bg-champagne/60 p-6 sm:p-8" aria-label={title}>
      <h2 className="font-serif text-3xl text-brown">{title}</h2>

      {showItems && (
        <ul className="mt-6 max-h-[340px] divide-y divide-gold/25 overflow-y-auto border-y border-gold/30">
          {lines.map((l) => (
            <li key={l.product.id} className="flex items-center gap-4 py-4">
              <div className={`relative size-16 shrink-0 ${productFrame}`}>
                {l.product.images[0] && <img src={l.product.images[0]} alt="" className="size-full object-cover" />}
                <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-brown text-[11px] text-ivory">{l.quantity}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-lg leading-tight text-brown">{l.product.name}</p>
                <p className="text-xs text-brown/60">{l.product.volume}</p>
              </div>
              <p className="text-sm tabular-nums text-brown">{formatCurrency(l.lineTotal)}</p>
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-6 space-y-3 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-brown/75">Sous-total</dt>
          <dd className="tabular-nums text-brown">{formatCurrency(subtotal)}</dd>
        </div>
        {shippingKnown ? (
          <div className="flex justify-between">
            <dt className="text-brown/75">Livraison</dt>
            <dd className="tabular-nums text-brown">{shipping === 0 ? "Offerte" : formatCurrency(shipping)}</dd>
          </div>
        ) : (
          <div className="flex justify-between">
            <dt className="text-brown/75">Livraison</dt>
            <dd className="text-[13px] italic text-brown/50">Choisissez votre zone</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-gold/50 pt-4">
          <dt className="font-serif text-2xl text-brown">Total</dt>
          <dd className="text-xl font-medium tabular-nums text-gold-deep">
            {/* Sans zone choisie, le total n'est pas définitif : on affiche le
                sous-total, et la mention sous le bloc l'explique. */}
            {shippingKnown ? formatCurrency(total) : formatCurrency(subtotal)}
          </dd>
        </div>
      </dl>

      {remainingForFreeShipping > 0 && lines.length > 0 && (
        <p className="mt-5 flex items-start gap-2.5 bg-ivory/80 p-3.5 text-[13px] text-brown/80">
          <Icon name="local_shipping" className="text-[20px] text-gold-deep" />
          Plus que <strong className="font-semibold text-brown">{formatCurrency(remainingForFreeShipping)}</strong> pour profiter de la livraison offerte.
        </p>
      )}
      {children && <div className="mt-7 space-y-3">{children}</div>}
    </aside>
  );
}
