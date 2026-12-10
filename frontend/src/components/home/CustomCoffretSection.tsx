import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

/** Points concrets de la composition, repris de la page sur mesure. */
const points = [
  { icon: "redeem", text: "À partir de 2 produits choisis librement" },
  { icon: "sell", text: "Le prix est la somme des créations sélectionnées" },
  { icon: "local_shipping", text: "Livraison suivie à Dakar et en régions" },
];

const slides = IMAGES.customCoffretSlides;

/**
 * Invitation à composer un coffret sur mesure, placée sous la sélection de
 * produits de l'accueil. Le visuel — un carrousel de trois écrins — est
 * encadré comme un carton d'invitation.
 */
export function CustomCoffretSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Rotation toutes les 3 s. Suspendue au survol et au focus, et désactivée
  // pour qui préfère réduire les animations.
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % slides.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section
      className="border-y border-gold/25 bg-champagne py-20 sm:py-24"
      aria-labelledby="custom-coffret-home-title"
    >
      <Container className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <Reveal
            as="p"
            className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep"
          >
            <span className="h-px w-10 bg-gold-deep/70" />
            Création sur mesure
          </Reveal>

          <Reveal delay={80}>
            <h2
              id="custom-coffret-home-title"
              className="font-serif text-4xl leading-[1.08] text-brown sm:text-5xl lg:text-[3.4rem]"
            >
              Composez votre coffret personnalisé.
            </h2>
          </Reveal>

          <Reveal as="p" delay={140} blur={false} className="mt-5 max-w-lg text-base leading-relaxed text-brown/75">
            Choisissez vos parfums, vos encens et vos objets de rituel : votre coffret se crée selon vos
            envies, pour offrir ou pour vous faire plaisir.
          </Reveal>

          <StaggeredReveal as="ul" className="mt-8 space-y-4" staggerDelay={90}>
            {points.map((point) => (
              <li key={point.text} className="flex items-center gap-3.5 text-sm text-brown/85">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-ivory text-gold-deep">
                  <Icon name={point.icon} className="text-[20px]" />
                </span>
                {point.text}
              </li>
            ))}
          </StaggeredReveal>

          <Reveal delay={220} className="mt-9">
            <Button
              to={ROUTES.customCoffret}
              variant="dark"
              size="lg"
              iconRight="arrow_forward"
              className="hover:bg-gold hover:text-brown"
            >
              Créer mon coffret
            </Button>
          </Reveal>
        </div>

        {/* Colonne texte large, visuel contenu : sur ordinateur, un cadre de
            même largeur que la colonne paraissait trop imposant. */}
        <Reveal delay={160} className="mx-auto w-full max-w-md lg:max-w-[440px]">
          <Link
            to={ROUTES.customCoffret}
            aria-label="Composer un coffret personnalisé"
            className="group block border border-gold/50 bg-ivory p-2.5 shadow-soft transition-colors hover:border-gold-deep sm:p-3"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            {/* Fondu enchaîné : les visuels sont superposés, seul l'actif est
                opaque. La rotation s'arrête au survol, au focus clavier, et
                reste immobile si l'utilisateur refuse les animations. */}
            <div className="relative aspect-[4/5] overflow-hidden bg-champagne">
              {IMAGES.customCoffretSlides.map((src, index) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className={cn(
                    "absolute inset-0 size-full object-cover transition-all duration-700 ease-out group-hover:scale-105",
                    index === active ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
            </div>
          </Link>

          <div className="mt-5 flex justify-center gap-2" aria-hidden="true">
            {IMAGES.customCoffretSlides.map((src, index) => (
              <span
                key={src}
                className={cn(
                  "h-px transition-all duration-500",
                  index === active ? "w-10 bg-gold-deep" : "w-5 bg-gold/50",
                )}
              />
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
