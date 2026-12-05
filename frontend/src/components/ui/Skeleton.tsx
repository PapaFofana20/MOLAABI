import { cn } from "@/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse bg-champagne", className)} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Chargement">
      <Skeleton className="aspect-[4/5] w-full" />
      <Skeleton className="mx-auto h-4 w-2/3" />
      <Skeleton className="mx-auto h-4 w-1/3" />
    </div>
  );
}
