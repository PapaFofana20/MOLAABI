import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useCart } from "@/hooks/useCart";
import { effectivePrice, isOnSale } from "@/services/productService";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { PriceTag } from "./PriceTag";
import { productFrame, productFrameHover } from "./productFrame";

interface ProductCardProps {
  product: Product;
  categoryName?: string;
  className?: string;
}

export function ProductCard({ product, categoryName, className }: ProductCardProps) {
  const { addItem } = useCart();
  const toast = useToast();
  const soldOut = product.stock <= 0;
  const sale = isOnSale(product);
  const discount = sale && product.price > 0 ? Math.round((1 - effectivePrice(product) / product.price) * 100) : 0;
  const link = ROUTES.product(product.slug);

  const handleAdd = () => {
    const result = addItem(product, 1);
    if (result === "unavailable") return toast({ title: "Produit indisponible", icon: "error" });
    if (result === "limit") return toast({ title: "Stock maximal atteint", description: `Il ne reste que ${product.stock} exemplaire(s).`, icon: "info" });
    toast({ title: "Ajouté au panier", description: product.name, action: { label: "Voir", to: ROUTES.cart } });
  };

  return (
    <article className={cn("group flex flex-col", className)}>
      <Link
        to={link}
        className={cn(
          "relative block aspect-[4/5] overflow-hidden transition-shadow duration-500",
          productFrame,
          productFrameHover,
        )}
        aria-label={`Voir ${product.name}`}
      >
        {product.images[0] && (
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={cn(
              "absolute inset-0 size-full object-cover transition-all duration-700 ease-out group-hover:scale-105",
              product.images[1] && "group-hover:opacity-0",
              soldOut && "opacity-70",
            )}
          />
        )}
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full scale-105 object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-100 group-hover:opacity-100"
          />
        )}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {soldOut ? (
            <Badge tone="light">Épuisé</Badge>
          ) : (
            <>
              {product.isNew && <Badge tone="dark">Nouveau</Badge>}
              {sale && discount > 0 && <Badge tone="gold">−{discount}%</Badge>}
            </>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col items-center px-1 pb-1 pt-5 text-center">
        {categoryName && <p className="mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.24em] text-gold-deep">{categoryName}</p>}
        <h3 className="font-serif text-[1.45rem] leading-tight text-brown">
          <Link to={link} className="hover:text-gold-deep">{product.name}</Link>
        </h3>
        <p className="mt-1 line-clamp-1 text-[13px] text-brown/60">{product.volume}</p>
        {/* Prix et bouton forment un bloc ancré en bas de la carte : sur mobile,
            deux produits côte à côte gardent leurs boutons « Ajouter au panier »
            alignés, même si le nom occupe une ligne de plus ou si la contenance
            est absente. */}
        <div className="mt-auto flex w-full flex-col items-center pt-2">
          <PriceTag product={product} />
          <Button
            variant="soft"
            size="sm"
            shape="pill"
            icon="shopping_bag"
            className="mt-4 w-full max-w-[220px] !tracking-[0.04em]"
            onClick={handleAdd}
            disabled={soldOut}
          >
            {soldOut ? "Épuisé" : "Ajouter au panier"}
          </Button>
        </div>
      </div>
    </article>
  );
}

function Badge({ tone, children }: { tone: "dark" | "gold" | "light"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em]",
        tone === "dark" && "bg-brown text-ivory",
        tone === "gold" && "bg-gold-deep text-ivory",
        tone === "light" && "bg-ivory text-brown",
      )}
    >
      {children}
    </span>
  );
}
