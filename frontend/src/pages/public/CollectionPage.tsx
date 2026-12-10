import { Link, useParams } from "react-router-dom";
import { PageHero } from "@/components/layout/PageHero";
import { ProductGrid } from "@/components/products/ProductGrid";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TextileMotif } from "@/components/ui/TextileMotif";
import { collectionBySlug } from "@/data/collections";
import { useProducts } from "@/hooks/useProducts";
import { ROUTES } from "@/utils/constants";
import { findCategoryId } from "@/utils/helpers";

/**
 * Page d'une collection de la page d'accueil (Senteurs, Accessoires, Coffrets).
 *
 * Elle présente les sous-catégories de la collection dans des arches
 * reprenant le langage graphique du site (champagne, or, motif textile),
 * puis une sélection de produits de la collection. Chaque sous-catégorie
 * mène à la boutique filtrée sur la catégorie la plus proche.
 */
export default function CollectionPage() {
  const { slug = "" } = useParams();
  const collection = collectionBySlug(slug);
  const { published, categories } = useProducts();

  if (!collection) {
    return (
      <Container className="py-24">
        <EmptyState
          title="Collection introuvable"
          description="Cette collection n'existe pas ou n'est plus disponible."
          action={<Button to={ROUTES.home}>Retour à l'accueil</Button>}
        />
      </Container>
    );
  }

  // La collection rassemble sa catégorie parente et toutes ses sous-catégories :
  // les produits peuvent être rangés à l'un ou l'autre niveau. Une sous-catégorie
  // sans catégorie en base (page dédiée) n'entre pas dans ce filtre.
  const subcategoryKeys = collection.subcategories
    .map((subcategory) => subcategory.shopCategory)
    .filter((key): key is string => Boolean(key));
  const categoryIds = Array.from(
    new Set(
      [...collection.categoryKeys, ...subcategoryKeys]
        .map((key) => findCategoryId(categories, key))
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const parentCategoryId = findCategoryId(categories, ...collection.categoryKeys);
  const shopHref = categoryIds.length
    ? `${ROUTES.shop}?categorie=${categoryIds.map(encodeURIComponent).join(",")}`
    : ROUTES.shop;
  const products = published.filter((product) => categoryIds.includes(product.categoryId)).slice(0, 8);

  const hrefFor = (key?: string) => {
    const id = (key ? findCategoryId(categories, key) : undefined) ?? parentCategoryId;
    if (id) return `${ROUTES.shop}?categorie=${encodeURIComponent(id)}`;
    // Catégorie pas encore créée en base : on retombe sur la collection entière.
    return shopHref;
  };

  // Toutes les collections partagent la grille de quatre colonnes de Senteurs :
  // les arches d'Accessoires et de Coffrets gardent donc la même taille. Avec
  // deux sous-catégories, le groupe est centré sur les colonnes 2 et 3.
  const centeredPair = collection.subcategories.length === 2;

  return (
    <>
      <PageHero
        crumb={collection.title}
        eyebrow={collection.tagline}
        title={collection.title}
        description={collection.description}
        animated
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Button to={shopHref} variant="dark" iconRight="arrow_forward">
            Voir la boutique
          </Button>
        </div>
      </PageHero>

      <section className="bg-paper py-20 sm:py-24" aria-labelledby="subcategories-title">
        <Container>
          <Reveal id="subcategories-title">
            <SectionHeading
              align="center"
              eyebrow="Explorer"
              title="Les sous-catégories."
              description="Choisissez une famille pour découvrir les pièces qui la composent."
            />
          </Reveal>

          <StaggeredReveal
            as="ul"
            className="mt-14 grid gap-10 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4 lg:gap-10"
            staggerDelay={110}
          >
            {collection.subcategories.map((subcategory, index) => (
              <li
                key={subcategory.title}
                className={centeredPair && index === 0 ? "lg:col-start-2" : undefined}
              >
                <Link
                  to={subcategory.href ?? hrefFor(subcategory.shopCategory)}
                  className="group block text-center"
                >
                  <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-t-full border border-gold/40 bg-champagne/60 transition-colors group-hover:border-gold-deep">
                    {subcategory.image ? (
                      // Sous-catégorie illustrée : le visuel seul remplit l'arche,
                      // sans numéro ni libellé par-dessus la photographie.
                      // Le zoom éventuel est porté par l'enveloppe, pour ne pas
                      // entrer en conflit avec l'agrandissement au survol.
                      <div
                        className="absolute inset-0"
                        style={subcategory.imageScale ? { transform: `scale(${subcategory.imageScale})` } : undefined}
                      >
                        <img
                          src={subcategory.image}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <>
                        <TextileMotif variant="champagne" className="opacity-80" />
                        <div className="relative z-10 flex flex-col items-center px-6">
                          <span className="mb-4 font-serif text-sm tracking-[0.32em] text-gold-deep">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <Icon
                            name={subcategory.icon}
                            weight={200}
                            className="text-[64px] text-gold-deep transition-transform duration-500 group-hover:scale-110"
                          />
                          <span className="mt-6 text-[11px] font-medium uppercase tracking-[0.28em] text-brown/60 transition-colors group-hover:text-gold-deep">
                            Découvrir
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  <h3 className="mt-6 font-serif text-2xl leading-tight text-brown sm:text-3xl">
                    {subcategory.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-brown/65">
                    {subcategory.description}
                  </p>
                </Link>
              </li>
            ))}
          </StaggeredReveal>
        </Container>
      </section>

      {products.length > 0 && (
        <section className="bg-ivory py-20 sm:py-24" aria-labelledby="collection-products-title">
          <Container>
            <Reveal id="collection-products-title">
              <SectionHeading align="center" eyebrow="La sélection" title="Une première sélection de la maison." />
            </Reveal>
            <ProductGrid products={products} className="mt-12" staggered staggerDelay={90} />
            <Reveal className="mt-12 text-center" delay={140}>
              <Button to={shopHref} variant="secondary" size="lg" iconRight="arrow_forward">
                Voir toute la collection
              </Button>
            </Reveal>
          </Container>
        </section>
      )}
    </>
  );
}
