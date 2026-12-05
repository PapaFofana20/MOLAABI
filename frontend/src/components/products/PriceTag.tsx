import { effectivePrice, isOnSale } from "@/services/productService";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { formatCurrency } from "@/utils/formatCurrency";

interface PriceTagProps {
  product: Pick<Product, "price" | "salePrice">;
  size?: "md" | "lg";
  align?: "center" | "left";
}

export function PriceTag({ product, size = "md", align = "center" }: PriceTagProps) {
  const sale = isOnSale(product);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-0.5", align === "center" ? "justify-center" : "justify-start")}>
      <span className={cn("font-medium tabular-nums", size === "lg" ? "text-2xl" : "text-[15px]", sale ? "text-gold-deep" : "text-brown")}>
        {formatCurrency(effectivePrice(product))}
      </span>
      {sale && (
        <>
          <span className="sr-only">Prix initial</span>
          <s className={cn("tabular-nums text-brown/50", size === "lg" ? "text-base" : "text-[13px]")}>{formatCurrency(product.price)}</s>
        </>
      )}
    </p>
  );
}
