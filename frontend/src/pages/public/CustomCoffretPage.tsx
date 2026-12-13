import { useMemo, useState } from "react";
import { PageHero } from "@/components/layout/PageHero";
import { productFrame, productFrameActive, productFrameHover } from "@/components/products/productFrame";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { useToast } from "@/components/ui/Toast";
import { useCart } from "@/hooks/useCart";
import { useProducts } from "@/hooks/useProducts";
import { effectivePrice } from "@/services/productService";
import type { Product } from "@/types/product";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";

/** Nombre minimum de produits pour composer un coffret. */
const MIN_ITEMS = 2;

/**
 * Composition d'un coffret personnalisé.
 *
 * Le client choisit librement, parmi tous les produits disponibles de la
 * boutique, ceux qui composeront son coffret. Le panier reçoit ensuite chaque
 * produit choisi (quantité 1) : le total du coffret est la somme des produits,
 * sans supplément d'emballage.
 */
export default function CustomCoffretPage() {
  const { published, loading } = useProducts();
  const { addItem } = useCart();
  const toast = useToast();
  const [selection, setSelection] = useState<Record<string, number>>({});
  const [added, setAdded] = useState(false);

  const available = useMemo(
    () =>
      [...published]
        .filter((product) => product.stock > 0)
        .sort(
          (a, b) =>
            Number(b.isBestSeller) - Number(a.isBestSeller) ||
            Number(b.isNew) - Number(a.isNew) ||
            a.name.localeCompare(b.name),
        ),
    [published],
  );

  const selected = available.filter((product) => selection[product.id]);
  const count = selected.length;
  const subtotal = selected.reduce((sum, product) => sum + effectivePrice(product), 0);
  const missing = Math.max(0, MIN_ITEMS - count);

  const toggle = (product: Product) => {
    setAdded(false);
    setSelection((previous) => {
      if (previous[product.id]) {
        const next = { ...previous };
        delete next[product.id];
        return next;
      }
      return { ...previous, [product.id]: 1 };
    });
  };

  const clear = () => {
    setSelection({});
    setAdded(false);
  };

  const addSelection = () => {
    if (count < MIN_ITEMS) return;
    // Le résultat de `addItem` était ignoré : un produit indisponible ou déjà
    // au maximum de stock était sauté en silence, tandis que le message
    // annonçait que tout le coffret avait été ajouté.
    const unavailable: string[] = [];
    const capped: string[] = [];
    for (const product of selected) {
      const result = addItem(product, 1);
      if (result === "unavailable") unavailable.push(product.name);
      else if (result === "limit") capped.push(product.name);
    }

    if (unavailable.length === selected.length) {
      toast({ title: "Coffret indisponible", description: "Aucun des produits sélectionnés n'est en stock.", icon: "error" });
      return;
    }

    // La sélection est vidée : un second clic ajoutait auparavant toute la
    // composition une deuxième fois.
    setSelection({});
    setAdded(true);
    toast({
      title: "Coffret ajouté au panier",
      description:
        unavailable.length || capped.length
          ? `Ajouté avec ajustement : ${[...unavailable, ...capped].join(", ")} indisponible(s) ou plafonné(s) par le stock.`
          : "Les produits de votre composition ont été ajoutés.",
      icon: unavailable.length || capped.length ? "info" : "check_circle",
    });
  };

  return (
    <>
      <PageHero
        crumb="Coffrets personnalisés"
        eyebrow="Sur mesure"
        title="Composez votre coffret."
        description="Choisissez librement les produits qui composeront votre coffret. Le prix est simplement la somme des créations sélectionnées."
        animated
      >
        <p className="mt-5 flex items-center gap-2 text-sm text-brown/70">
          <Icon name="redeem" className="text-[20px] text-gold-deep" />
          À partir de {MIN_ITEMS} produits, à offrir ou à savourer.
        </p>
      </PageHero>

      <section className="bg-paper py-16 sm:py-20" aria-labelledby="custom-coffret-title">
        <Container className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-14">
          <div>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-gold/30 pb-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold-deep">La sélection</p>
                <h2 id="custom-coffret-title" className="mt-2 font-serif text-3xl font-bold text-brown sm:text-4xl">
                  Les produits disponibles
                </h2>
              </div>
              <p className="text-sm text-brown/55">
                {available.length} produit{available.length > 1 ? "s" : ""}
              </p>
            </div>

            {loading ? (
              <p role="status" className="text-sm text-brown/60">Chargement des produits…</p>
            ) : available.length === 0 ? (
              <EmptyState
                title="Aucun produit disponible"
                description="La boutique n'a momentanément aucun produit en stock. Revenez bientôt pour composer votre coffret."
                action={<Button to={ROUTES.shop}>Voir la boutique</Button>}
              />
            ) : (
              <StaggeredReveal as="ul" className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-3" staggerDelay={60}>
                {available.map((product) => {
                  const isSelected = Boolean(selection[product.id]);
                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => toggle(product)}
                        aria-pressed={isSelected}
                        className="group block w-full text-left"
                      >
                        <div
                          className={cn(
                            "relative aspect-[4/5] overflow-hidden transition-all",
                            productFrame,
                            isSelected ? productFrameActive : productFrameHover,
                          )}
                        >
                          {product.images[0] && (
                            <img
                              src={product.images[0]}
                              alt=""
                              loading="lazy"
                              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          )}
                          <span
                            className={cn(
                              "absolute right-3 top-3 flex size-8 items-center justify-center rounded-full transition-all",
                              isSelected
                                ? "bg-gold-deep text-ivory"
                                : "bg-ivory/90 text-brown opacity-0 group-hover:opacity-100",
                            )}
                          >
                            <Icon name={isSelected ? "check" : "add"} className="text-[18px]" />
                          </span>
                        </div>
                        <p className="mt-3 text-sm font-medium text-brown">{product.name}</p>
                        <p className="text-sm text-gold-deep">{formatCurrency(effectivePrice(product))}</p>
                      </button>
                    </li>
                  );
                })}
              </StaggeredReveal>
            )}
          </div>

          <Reveal as="aside" className="lg:sticky lg:top-24" delay={120} blur={false}>
            <div className="border border-gold/40 bg-ivory p-5 sm:p-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold-deep">Votre composition</p>
              <h2 className="mt-2 font-serif text-2xl text-brown">Mon coffret</h2>
              <p className="mt-1 text-sm text-brown/55" aria-live="polite">
                {count} produit{count > 1 ? "s" : ""} sélectionné{count > 1 ? "s" : ""}
              </p>

              {count === 0 ? (
                <p className="mt-6 border-t border-gold/30 pt-5 text-sm leading-relaxed text-brown/65">
                  Sélectionnez au moins {MIN_ITEMS} produits parmi ceux de la boutique : votre coffret se
                  compose librement, selon vos envies.
                </p>
              ) : (
                <ul className="mt-5 max-h-72 space-y-3 overflow-auto border-t border-gold/30 pt-5 pr-1">
                  {selected.map((product) => (
                    <li key={product.id} className="flex items-center gap-3">
                      {product.images[0] && (
                        <img src={product.images[0]} alt="" className={cn("size-12 shrink-0 object-cover", productFrame)} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-brown">{product.name}</p>
                        <p className="text-xs tabular-nums text-brown/55">{formatCurrency(effectivePrice(product))}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggle(product)}
                        aria-label={`Retirer ${product.name}`}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-brown/50 transition-colors hover:bg-champagne hover:text-brown"
                      >
                        <Icon name="close" className="text-[18px]" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 flex items-baseline justify-between border-t border-gold/30 pt-4">
                <span className="text-sm text-brown/70">Total du coffret</span>
                <span className="font-serif text-2xl tabular-nums text-brown">{formatCurrency(subtotal)}</span>
              </div>

              <Button
                fullWidth
                size="lg"
                icon="shopping_bag"
                className="mt-5"
                onClick={addSelection}
                disabled={count < MIN_ITEMS}
              >
                Ajouter mon coffret
              </Button>
              {missing > 0 && (
                <p className="mt-2 text-center text-xs text-brown/55">
                  Ajoutez encore {missing} produit{missing > 1 ? "s" : ""}.
                </p>
              )}

              {added && (
                <div className="mt-4 border border-gold/40 bg-champagne/60 p-4" role="status">
                  <p className="text-sm text-brown">Votre coffret a été ajouté au panier.</p>
                  <Button to={ROUTES.cart} variant="secondary" size="sm" className="mt-3" iconRight="arrow_forward">
                    Voir mon panier
                  </Button>
                </div>
              )}

              {count > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="mt-4 w-full text-center text-xs font-medium uppercase tracking-[0.18em] text-brown/50 underline underline-offset-4 transition-colors hover:text-gold-deep"
                >
                  Vider ma sélection
                </button>
              )}
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
