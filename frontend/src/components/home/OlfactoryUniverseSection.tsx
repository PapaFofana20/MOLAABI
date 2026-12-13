import { useEffect, useState } from "react";
import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

const SLIDE_INTERVAL_MS = 4500;

const slides = [
  {
    src: IMAGES.carousel.soCharm,
    alt: "Pot d'encens So'Charm MOLAABI, couvercle doré, posé sur un socle en marbre",
  },
  {
    src: IMAGES.carousel.goldenSpice,
    alt: "Flacon vaporisateur Golden Spice MOLAABI au liquide ambré, posé sur des blocs de pierre",
  },
  {
    src: IMAGES.carousel.snowFlakes,
    alt: "Pot d'encens Snow Flakes MOLAABI, couvercle doré, présenté sur du marbre et du lin",
  },
  {
    src: IMAGES.carousel.lotusFleur,
    alt: "Flacon vaporisateur Lotus Fleur MOLAABI au liquide transparent, entouré de fleurs et de tissu satiné",
  },
];

/**
 * Section éditoriale « L'art de parfumer vos instants ».
 *
 * Remplace l'ancien parcours de commande en trois gestes par une mise en avant
 * de l'univers olfactif : encens, parfums d'ambiance et diffuseurs. Même
 * langage graphique que les autres sections (ivoire/champagne, filet doré,
 * typographie serif, boutons de la maison).
 */
export function OlfactoryUniverseSection() {
  const [active, setActive] = useState(0);

  // Défilement automatique du carrousel, désactivé si l'utilisateur préfère
  // réduire les animations. Aucun contrôle visible : les filets sous l'image
  // indiquent simplement la position dans la série.
  useEffect(() => {
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => setActive((index) => (index + 1) % slides.length), SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="bg-paper py-20 sm:py-28" aria-labelledby="olfactory-universe-title">
      <Container className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <div id="olfactory-universe-title">
            <SectionHeading align="left" eyebrow="L'univers MOLAABI" title="L'élégance des senteurs, l'âme de vos espaces." />
          </div>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-brown/65">
            Découvrez un univers de senteurs délicates, d'encens envoûtants et de parfums d'ambiance
            soigneusement sélectionnés pour transformer votre intérieur et sublimer chaque instant.
          </p>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-brown/65">
            Des résines naturelles aux bâtonnets d'encens, en passant par les brumes et les huiles
            parfumées, chaque création est choisie pour sa tenue, sa douceur et sa capacité à habiller
            une pièce. Nos encensoirs, diffuseurs et bougies accompagnent ces senteurs dans un rituel
            simple, lent et raffiné.
          </p>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-brown/65">
            La boutique MOLAABI réunit également des coffrets prêts à offrir et des compositions
            personnalisables : de quoi trouver la senteur qui vous ressemble, pour vous ou pour ceux
            que vous aimez.
          </p>
          <div className="mt-9">
            <Button
              to={ROUTES.shop}
              variant="dark"
              size="lg"
              iconRight="arrow_forward"
              className="hover:bg-gold hover:text-brown"
            >
              Découvrir notre univers
            </Button>
          </div>
        </Reveal>

        <Reveal delay={120} blur={false} className="mb-4">
          <div className="relative mx-auto w-full max-w-[540px]">
            {/* Filet doré décalé, comme les visuels éditoriaux de la maison. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-4 -left-4 hidden h-2/3 w-2/3 border border-gold/60 sm:block"
            />

            <div className="relative overflow-hidden border border-gold/40 bg-champagne p-2.5 sm:p-3">
              <div className="relative aspect-[4/5] overflow-hidden" role="group" aria-label="Univers MOLAABI : encens et parfums d'ambiance">
                {slides.map((slide, index) => (
                  <img
                    key={slide.src}
                    src={slide.src}
                    alt={index === active ? slide.alt : ""}
                    aria-hidden={index !== active}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className={cn(
                      "absolute inset-0 size-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none",
                      index === active ? "opacity-100" : "opacity-0",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
