import { useProducts } from "@/hooks/useProducts";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  columns?: 3 | 4;
  className?: string;
}

export function ProductGrid({ products, columns = 4, className }: ProductGridProps) {
  const { categories } = useProducts();
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name;
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:gap-x-8 lg:gap-y-14",
        columns === 4 ? "md:grid-cols-3 xl:grid-cols-4" : "md:grid-cols-3",
        className,
      )}
    >
      {products.map((p) => (
        <ProductCard key={p.id} product={p} categoryName={nameOf(p.categoryId)} />
      ))}
    </div>
  );
}
