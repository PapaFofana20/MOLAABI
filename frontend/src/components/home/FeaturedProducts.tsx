import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductGrid } from "@/components/products/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { ROUTES } from "@/utils/constants";

/** Nombre de produits affichés dans la sélection de la page d'accueil. */
const FEATURED_LIMIT = 12;

export function FeaturedProducts() {
  const { published } = useProducts();
  // Même si la boutique en compte davantage, la vitrine de l'accueil reste
  // bornée à 12 produits (sélection par défaut : meilleures ventes puis nouveautés).
  const featured = [...published]
    .filter((p) => p.stock > 0)
    .sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || Number(b.isNew) - Number(a.isNew))
    .slice(0, FEATURED_LIMIT);

  return (
    <section className="bg-champagne/55 py-20 sm:py-28" aria-labelledby="featured-title">
      <Container>
        <Reveal id="featured-title">
          <SectionHeading
            eyebrow="L'EXPÉRIENCE OLFACTIVE"
            title="Laissez les senteurs transformer votre intérieur."
            description="Avec MOLAABI, découvrez une nouvelle façon de parfumer vos espaces. Des instants parfumés qui enveloppent votre intérieur et créent une atmosphère chaleureuse, délicate et apaisante."
          />
        </Reveal>
        <ProductGrid products={featured} className="mt-14" staggered staggerDelay={100} />
        <Reveal className="mt-16 text-center" delay={180}>
          <Button to={ROUTES.shop} variant="secondary" size="lg" iconRight="arrow_forward">
            Voir toute la boutique
          </Button>
        </Reveal>
      </Container>
    </section>
  );
}