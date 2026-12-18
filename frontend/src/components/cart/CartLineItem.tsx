import { Link } from "react-router-dom";
import { productFrame } from "@/components/products/productFrame";
import { Icon } from "@/components/ui/Icon";
import { QuantitySelector } from "@/components/ui/QuantitySelector";
import type { CartLine } from "@/hooks/useCart";
import { ROUTES, MAX_ORDER_QUANTITY } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";

interface CartLineItemProps {
  line: CartLine;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

export function CartLineItem({ line, onQuantityChange, onRemove }: CartLineItemProps) {
  const { product, quantity, unitPrice, lineTotal } = line;
  return (
    <li className="grid grid-cols-[96px_1fr] gap-4 py-6 sm:grid-cols-[130px_1fr_auto] sm:gap-6">
      <Link to={ROUTES.product(product.slug)} className={`block aspect-[4/5] overflow-hidden ${productFrame}`}>
        {product.images[0] && <img src={product.images[0]} alt={product.name} loading="lazy" className="size-full object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-col">
        <Link to={ROUTES.product(product.slug)} className="font-serif text-2xl leading-tight text-brown hover:text-gold-deep">
          {product.name}
        </Link>
        <p className="mt-1 text-[13px] text-brown/60">{product.volume}</p>
        <p className="mt-2 text-sm text-brown/80">{formatCurrency(unitPrice)} <span className="text-brown/50">/ unité</span></p>
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-4">
          <QuantitySelector size="sm" value={quantity} max={Math.min(MAX_ORDER_QUANTITY, product.stock)} onChange={(v) => onQuantityChange(product.id, v)} label={`Quantité de ${product.name}`} />
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            className="flex items-center gap-1.5 text-[13px] text-brown/70 underline-offset-4 transition-colors hover:text-gold-deep hover:underline"
          >
            <Icon name="delete" className="text-[18px]" />
            Retirer
          </button>
        </div>
      </div>
      <p className="col-span-2 flex items-center justify-between border-t border-gold/20 pt-3 text-brown sm:col-span-1 sm:block sm:border-0 sm:pt-0 sm:text-right">
        <span className="text-xs uppercase tracking-widest text-brown/50 sm:hidden">Total</span>
        <span className="font-medium tabular-nums">{formatCurrency(lineTotal)}</span>
      </p>
    </li>
  );
}
