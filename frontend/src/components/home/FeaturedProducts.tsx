import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductGrid } from "@/components/products/ProductGrid";
import { useProducts } from "@/hooks/useProducts";
import { ROUTES } from "@/utils/constants";

export function FeaturedProducts() {
  const { published } = useProducts();
  const featured = [...published]
    .filter((p) => p.stock > 0)
    .sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || Number(b.isNew) - Number(a.isNew))
    .slice(0, 8);

  return (
    <section className="bg-champagne/55 py-20 sm:py-28" aria-labelledby="featured-title">
      <Container>
        <div id="featured-title">
          <SectionHeading
            eyebrow="L'EXPÉRIENCE OLFACTIVE"
            title="Laissez les senteurs transformer votre intérieur."
            description="Avec MOLAABI, découvrez une nouvelle façon de parfumer vos espaces. Des instants parfumés qui enveloppent votre intérieur et créent une atmosphère chaleureuse, délicate et apaisante."
          />
        </div>
        <ProductGrid products={featured} className="mt-14" />
        <div className="mt-16 text-center">
          <Button to={ROUTES.shop} variant="secondary" size="lg" iconRight="arrow_forward">
            Voir toute la boutique
          </Button>
        </div>
      </Container>
    </section>
  );
}