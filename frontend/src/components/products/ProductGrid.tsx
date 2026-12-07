import { useProducts } from "@/hooks/useProducts";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { ProductCard } from "./ProductCard";
import { StaggeredReveal } from "@/components/ui/Reveal";

interface ProductGridProps {
  products: Product[];
  columns?: 3 | 4;
  className?: string;
  /** Activer l'animation en cascade pour les cartes */
  staggered?: boolean;
  /** Délai entre chaque carte en ms */
  staggerDelay?: number;
}

export function ProductGrid({ products, columns = 4, className, staggered = false, staggerDelay = 100 }: ProductGridProps) {
  const { categories } = useProducts();
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name;
  
  const gridClassName = cn(
    "grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:gap-x-8 lg:gap-y-14",
    columns === 4 ? "md:grid-cols-3 xl:grid-cols-4" : "md:grid-cols-3",
    className,
  );

  const children = products.map((p) => (
    <ProductCard key={p.id} product={p} categoryName={nameOf(p.categoryId)} />
  ));

  if (staggered) {
    return <StaggeredReveal as="div" className={gridClassName} staggerDelay={staggerDelay}>{children}</StaggeredReveal>;
  }

  return <div className={gridClassName}>{children}</div>;
}
