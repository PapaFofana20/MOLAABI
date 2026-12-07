import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/utils/constants";
import { Reveal } from "@/components/ui/Reveal";

export function EditorialBanner() {
  return (
    <section className="relative isolate overflow-hidden bg-brown text-ivory" aria-labelledby="editorial-title">
      <img
        src={IMAGES.editorialHome}
        alt=""
        loading="lazy"
        className="absolute inset-y-0 left-0 -z-10 h-full w-full object-contain object-[70%_center] opacity-60 lg:opacity-100"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brown via-brown/85 to-brown/30 lg:via-brown/60 lg:to-transparent" />
      <Container className="relative py-16 sm:py-24 lg:py-32">
        <div className="max-w-xl">
          <Reveal as="p" className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold">
            <span className="h-px w-10 bg-gold" />
            Ressentir le luxe
          </Reveal>
          <Reveal className="mb-6" delay={80}>
            <h2 className="font-serif text-5xl leading-[1.02] sm:text-6xl lg:text-7xl text-white">
              Des créations pensées pour éveiller vos sens.
            </h2>
          </Reveal>
          <Reveal as="p" className="mt-4 max-w-md text-base leading-relaxed text-ivory/75" delay={160} blur={false}>
            Découvrez une sélection de créations qui associent plaisir olfactif, esthétique et raffinement. Chaque produit apporte sa propre signature à votre intérieur.
          </Reveal>
          <Reveal className="mt-4 flex flex-wrap gap-4" delay={240}>
            <Button to={ROUTES.about} variant="light" size="lg" iconRight="arrow_forward">
              Découvrir l'univers
            </Button>
            <Button to={`${ROUTES.shop}?categorie=encens`} variant="outlineLight" size="lg">
              Nos encens
            </Button>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}