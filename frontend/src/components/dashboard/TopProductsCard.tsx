import { AdminCard } from "@/components/ui/AdminCard";
import type { TopProduct } from "@/types/dashboard";
import { formatCurrency } from "@/utils/formatCurrency";

export function TopProductsCard({ products, className }: { products: TopProduct[]; className?: string }) {
  const max = Math.max(1, ...products.map((p) => p.quantity));
  return (
    <AdminCard title="Produits les plus vendus" subtitle="Par quantité vendue" icon="workspace_premium" className={className}>
      {products.length === 0 ? (
        <p className="py-8 text-center text-sm text-brown/60">Aucune vente pour le moment.</p>
      ) : (
        <ol className="space-y-5">
          {products.map((p, i) => (
            <li key={p.productId}>
              <div className="flex items-center gap-3">
                {p.image && <img src={p.image} alt="" className="size-11 shrink-0 rounded-2xl bg-champagne object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-brown">{p.name}</p>
                  <p className="text-xs text-brown/60">{formatCurrency(p.revenue)}</p>
                </div>
                <span className="rounded-full bg-champagne px-3 py-1 text-xs font-bold text-brown">{p.quantity} vendus</span>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-champagne" role="presentation">
                <div className="h-full rounded-full bg-gold-deep" style={{ width: `${(p.quantity / max) * 100}%`, opacity: 1 - i * 0.12 }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </AdminCard>
  );
}
