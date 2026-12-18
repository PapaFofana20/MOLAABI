import { useEffect, useMemo, useState } from "react";
import { PageHero } from "@/components/layout/PageHero";
import { ProductGrid } from "@/components/products/ProductGrid";
import { ShopFilters } from "@/components/shop/ShopFilters";
import { PRICE_RANGES, SORT_OPTIONS } from "@/components/shop/shopConfig";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { StaggeredReveal } from "@/components/ui/Reveal";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useProducts } from "@/hooks/useProducts";
import { useShopFilters } from "@/hooks/useShopFilters";
import { productSelectors } from "@/services/productService";
import { MOBILE_PAGE_SIZE, PAGE_SIZE, ROUTES } from "@/utils/constants";
import { useNavigate } from "react-router-dom";

/** Sous 768 px, la grille passe à 2 colonnes : on affiche 10 produits (5 rangées). */
const MOBILE_QUERY = "(max-width: 767px)";

export default function ShopPage() {
  const { published, categories, loading, error: loadError, reload } = useProducts();
  const { state, setFilter, reset, activeCount } = useShopFilters();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const pageSize = isMobile ? MOBILE_PAGE_SIZE : PAGE_SIZE;
  const [visible, setVisible] = useState(pageSize);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const navigate = useNavigate();

  const range = PRICE_RANGES.find((r) => r.id === state.price);
  // Clé stable : le tableau d'identifiants est recréé à chaque rendu.
  const categoryKey = state.categoryIds.join(",");

  const filtered = useMemo(
    () =>
      productSelectors.filter(published, {
        query: state.query,
        categoryId: state.category,
        categoryIds: state.categoryIds,
        collection: state.collection,
        sort: state.sort,
        min: range?.min,
        max: range?.max,
      }),
    // `categoryKey` est indispensable : avec plusieurs identifiants,
    // `state.category` vaut "all" et ne change pas d'une sélection à l'autre,
    // si bien que la liste gardait le résultat précédent.
    [published, state.query, state.category, categoryKey, state.collection, state.sort, range],
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    published.forEach((p) => (map[p.categoryId] = (map[p.categoryId] ?? 0) + 1));
    return map;
  }, [published]);

  useEffect(() => setVisible(pageSize), [state.query, categoryKey, state.collection, state.sort, state.price, pageSize]);

  const shown = filtered.slice(0, visible);
  const activeCategory = categories.find((c) => c.id === state.category);

  const filtersPanel = (
    <ShopFilters
      state={state}
      categories={categories}
      counts={counts}
      total={published.length}
      onChange={setFilter}
      onReset={reset}
      hasActive={activeCount > 0}
    />
  );

  return (
    <>
      <PageHero
        crumb="Boutique"
        eyebrow={activeCategory ? activeCategory.tagline : "La collection"}
        title="Découvrez l'univers MOLAABI."
        description={
          activeCategory
            ? activeCategory.description
            : "Explorez nos créations olfactives, nos encens naturels et nos objets de rituel, sélectionnés pour leur élégance et leur caractère."
        }
      />

      <section className="bg-paper py-10 sm:py-14">
        <Container>
          {/* Catégories rapides */}
          <StaggeredReveal as="div" className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Catégories rapides" staggerDelay={60}>
            {[{ id: "all", name: "Tout" }, ...categories].map((c) => {
              const active = c.id === "all" ? state.categoryIds.length === 0 : state.categoryIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilter({ categorie: c.id })}
                  aria-pressed={active}
                  className={`shrink-0 border px-4 py-2 text-[13px] transition-colors ${
                    active ? "border-brown bg-brown text-ivory" : "border-gold/60 text-brown hover:border-gold-deep hover:bg-champagne/60"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </StaggeredReveal>

          {/* Barre d'outils */}
          <StaggeredReveal as="div" className="mb-10 grid gap-4 border-y border-gold/30 py-4 sm:grid-cols-[1fr_auto] sm:items-center lg:grid-cols-[auto_1fr_auto] lg:gap-8" staggerDelay={80}>
            <p className="text-sm text-brown/80" aria-live="polite">
              <span className="font-medium text-brown">{filtered.length}</span> produit{filtered.length > 1 ? "s" : ""}
              {state.query && <> pour « {state.query} »</>}
            </p>
            <div className="relative order-first sm:order-none lg:max-w-md lg:justify-self-center lg:w-full">
              <label htmlFor="shop-search" className="sr-only">Rechercher un produit</label>
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-gold-deep" />
              <input
                id="shop-search"
                type="search"
                value={state.query}
                onChange={(e) => setFilter({ q: e.target.value })}
                placeholder="Rechercher un parfum, une note…"
                className="w-full border border-gold/60 bg-ivory py-3 pl-12 pr-4 text-[16px] text-brown outline-none transition-colors focus:border-gold-deep lg:text-sm"
              />
            </div>
            {/* z-30 indispensable : chaque élément de la barre et chaque carte
                produit forment un contexte d'empilement (animations d'apparition).
                Sans lui, le panneau du menu de tri, pourtant en z-index 60,
                passait sous les images des produits situés plus bas. */}
            <div className="relative z-30 flex items-center gap-3">
              <Button variant="secondary" size="sm" icon="tune" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                Filtres{activeCount > 0 && ` (${activeCount})`}
              </Button>
              <div className="flex-1 sm:w-56">
                <Select
                  ariaLabel="Trier par"
                  value={state.sort}
                  onChange={(value) => setFilter({ tri: value })}
                  options={SORT_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
                />
              </div>
            </div>
          </StaggeredReveal>

          <div className="grid gap-12 lg:grid-cols-[250px_1fr] xl:grid-cols-[270px_1fr]">
            <aside className="hidden lg:block" aria-label="Filtres">
              {/* Colonne de filtres avec son propre défilement : sur ordinateur,
                  elle reste visible sous l'en-tête et défile indépendamment de
                  la liste des produits (overscroll-contain évite d'entraîner
                  la page quand on arrive en bas des filtres). */}
              <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain pr-2 [scrollbar-gutter:stable]">
                {filtersPanel}
              </div>
            </aside>

            <div>
              {loadError && (
                <p role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
                  <span>Le catalogue est momentanément indisponible. Réessayez dans quelques instants.</span>
                  <button type="button" onClick={() => void reload()} className="shrink-0 font-bold underline">
                    Réessayer
                  </button>
                </p>
              )}
              {loading ? (
                <StaggeredReveal as="div" className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-8" staggerDelay={80}>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </StaggeredReveal>
              ) : filtered.length === 0 ? (
                <EmptyState
                  title="Aucun produit ne correspond"
                  description="Actuellement aucun produit n'est disponible. Essayez d'élargir votre recherche ou de modifier vos filtres pour découvrir d'autres créations."
                  action={<Button onClick={() => navigate(ROUTES.home, { replace: true })}>Retour à l'accueil</Button>}
                />
              ) : (
                <>
                  <ProductGrid products={shown} columns={3} staggered staggerDelay={80} />
                  <div className="mt-16 text-center">
                    <p className="mb-4 text-sm text-brown/65">
                      {shown.length} sur {filtered.length} produits affichés
                    </p>
                    <div className="mx-auto mb-6 h-px w-48 bg-gold/40">
                      <div className="h-px bg-gold-deep transition-all duration-500" style={{ width: `${(shown.length / filtered.length) * 100}%` }} />
                    </div>
                    {shown.length < filtered.length && (
                      <Button variant="secondary" size="lg" onClick={() => setVisible((v) => v + pageSize)}>
                        Voir plus
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </Container>
      </section>

      <Modal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres"
        footer={<Button onClick={() => setFiltersOpen(false)} fullWidth>Voir {filtered.length} produit{filtered.length > 1 ? "s" : ""}</Button>}
      >
        {filtersPanel}
      </Modal>
    </>
  );
}
