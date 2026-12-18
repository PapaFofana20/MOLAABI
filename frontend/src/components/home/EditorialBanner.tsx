import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/utils/constants";
import { Reveal } from "@/components/ui/Reveal";
import { useStore } from "@/hooks/useStore";
import { categoryStore } from "@/services/productService";
import { findCategoryId } from "@/utils/helpers";

export function EditorialBanner() {
  const categories = useStore(categoryStore);
  const incenseId = findCategoryId(categories, "encens");
  const incenseHref = incenseId ? `${ROUTES.shop}?categorie=${encodeURIComponent(incenseId)}` : ROUTES.shop;

  return (
    <section className="relative isolate overflow-hidden bg-ivory text-brown" aria-labelledby="editorial-title">
      <img
        src={IMAGES.editorialHome}
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_center]"
      />
      <Container className="relative py-16 sm:py-24 lg:py-32">
        {/* L'opacité ne s'applique qu'au bloc de texte (fond ivoire translucide)
            pour garder le titre lisible : la photographie reste pleinement
            visible autour, au lieu d'être lavée par un voile sur toute la section. */}
        <div className="max-w-xl bg-ivory/75 p-6 backdrop-blur-[2px] sm:p-8">
          <Reveal as="p" className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold">
            <span className="h-px w-10 bg-gold" />
            Ressentir le luxe
          </Reveal>
          <Reveal className="mb-6" delay={80}>
            <h2 className="font-serif text-5xl font-bold leading-[1.02] text-brown sm:text-6xl lg:text-7xl">
              Des créations pensées pour éveiller vos sens.
            </h2>
          </Reveal>
          <Reveal as="p" className="mt-4 max-w-md text-base leading-relaxed text-brown/80" delay={160} blur={false}>
            Découvrez une sélection de créations qui associent plaisir olfactif, esthétique et raffinement. Chaque produit apporte sa propre signature à votre intérieur.
          </Reveal>
          <Reveal className="mt-4 flex flex-wrap gap-4" delay={240}>
            <Button
              to={ROUTES.about}
              variant="dark"
              size="lg"
              iconRight="arrow_forward"
              className="hover:bg-gold hover:text-brown"
            >
              Découvrir l'univers
            </Button>
            <Button
              to={incenseHref}
              variant="dark"
              size="lg"
              className="hover:bg-gold hover:text-brown"
            >
              Nos encens
            </Button>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}