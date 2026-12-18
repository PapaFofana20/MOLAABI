import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { StockBadge } from "./StockBadge";

interface StockRowProps {
  product: Product;
  categoryName?: string;
  onChange: (id: string, inStock: boolean) => void;
  /** Une mise à jour est en cours pour cette ligne : on désactive le bouton. */
  busy?: boolean;
}

/**
 * Ligne de gestion de la disponibilité.
 *
 * Aucune quantité n'est saisie ni affichée : un seul bouton bascule le
 * produit entre « en stock » et « rupture de stock ». La quantité technique
 * conservée en base (IN_STOCK_QUANTITY) reste invisible.
 */
export function StockRow({ product, categoryName, onChange, busy }: StockRowProps) {
  const inStock = product.stock > 0;

  return (
    <li
      className={cn(
        "flex flex-col gap-4 rounded-3xl border p-4 sm:flex-row sm:items-center sm:gap-5",
        inStock ? "border-gold/25 bg-ivory" : "border-brown/40 bg-champagne/70",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {product.images[0] && <img src={product.images[0]} alt="" className="size-16 shrink-0 rounded-2xl bg-champagne object-cover" />}
        <div className="min-w-0 flex-1">
          <Link to={ROUTES.admin.editProduct(product.id)} className="block truncate font-bold hover:text-gold-deep">{product.name}</Link>
          <p className="truncate text-xs text-brown/55">{product.sku}{categoryName && ` · ${categoryName}`}</p>
        </div>
      </div>

      {/* flex-wrap : sur un écran étroit, le bouton passe à la ligne plutôt que
          de déborder de la carte. */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <StockBadge stock={product.stock} />
        <button
          type="button"
          disabled={busy}
          onClick={() => onChange(product.id, !inStock)}
          className={cn(
            "flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-50",
            inStock
              ? "border-brown/40 bg-ivory text-brown hover:border-brown hover:bg-brown hover:text-ivory"
              : "border-gold-deep bg-gold-deep text-ivory hover:border-brown hover:bg-brown",
          )}
        >
          <Icon name={inStock ? "block" : "check_circle"} className="text-[18px]" />
          {inStock ? "Mettre en rupture" : "Remettre en stock"}
        </button>
      </div>
    </li>
  );
}
