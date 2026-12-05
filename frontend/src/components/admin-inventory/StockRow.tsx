import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { LOW_STOCK_THRESHOLD, ROUTES } from "@/utils/constants";
import { StockBadge } from "./StockBadge";

interface StockRowProps {
  product: Product;
  categoryName?: string;
  onChange: (id: string, stock: number) => void;
}

const MAX_METER = 50;

export function StockRow({ product, categoryName, onChange }: StockRowProps) {
  const [draft, setDraft] = useState(String(product.stock));
  useEffect(() => setDraft(String(product.stock)), [product.stock]);

  const commit = (value: number) => {
    const next = Math.max(0, Math.floor(Number.isNaN(value) ? product.stock : value));
    setDraft(String(next));
    if (next !== product.stock) onChange(product.id, next);
  };

  const pct = Math.min(100, (product.stock / MAX_METER) * 100);
  const critical = product.stock <= LOW_STOCK_THRESHOLD;

  const step = "flex size-10 items-center justify-center rounded-full border border-gold/50 bg-ivory text-brown transition-colors hover:bg-gold-deep hover:text-ivory disabled:opacity-40 disabled:hover:bg-ivory disabled:hover:text-brown";

  return (
    <li className={cn("flex flex-col gap-4 rounded-3xl border p-4 sm:flex-row sm:items-center sm:gap-5", product.stock === 0 ? "border-brown/40 bg-champagne/70" : critical ? "border-gold bg-champagne/40" : "border-gold/25 bg-ivory")}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <img src={product.images[0]} alt="" className="size-16 shrink-0 rounded-2xl bg-champagne object-cover" />
        <div className="min-w-0 flex-1">
          <Link to={ROUTES.admin.editProduct(product.id)} className="block truncate font-bold hover:text-gold-deep">{product.name}</Link>
          <p className="truncate text-xs text-brown/55">{product.sku}{categoryName && ` · ${categoryName}`}</p>
          <div className="mt-2 flex items-center gap-3">
            <div className="h-2 w-full max-w-[200px] overflow-hidden rounded-full bg-champagne" role="presentation">
              <div className={cn("h-full rounded-full transition-all duration-500", product.stock === 0 ? "bg-brown" : critical ? "bg-gold" : "bg-gold-deep")} style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <StockBadge stock={product.stock} />
        <div className="flex items-center gap-1.5">
          <button type="button" className={step} onClick={() => commit(product.stock - 1)} disabled={product.stock <= 0} aria-label={`Retirer une unité de ${product.name}`}>
            <Icon name="remove" className="text-[18px]" />
          </button>
          <label className="sr-only" htmlFor={`stock-${product.id}`}>Quantité en stock de {product.name}</label>
          <input
            id={`stock-${product.id}`}
            type="number"
            min={0}
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit(Number(draft))}
            onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur())}
            className="h-10 w-16 rounded-full border border-gold/50 bg-ivory text-center text-sm font-bold outline-none focus:border-gold-deep [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button type="button" className={step} onClick={() => commit(product.stock + 1)} aria-label={`Ajouter une unité à ${product.name}`}>
            <Icon name="add" className="text-[18px]" />
          </button>
        </div>
      </div>
    </li>
  );
}
