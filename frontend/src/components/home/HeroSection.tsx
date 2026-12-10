import { useEffect, useState } from "react";
import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { ROUTES } from "@/utils/constants";

const HERO_SLIDE_INTERVAL_MS = 5000;

/** L'utilisateur a-t-il demandé à limiter les animations ? */
function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const slides = IMAGES.heroSlides;

  useEffect(() => {
    // Pas de rotation si l'utilisateur l'a désactivée, s'il l'a mise en pause,
    // ou si l'onglet est masqué. WCAG 2.2.2 : un contenu qui change seul doit
    // pouvoir être arrêté.
    if (!playing) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
    }, HERO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  return (
    <section className="relative isolate overflow-hidden bg-ivory lg:bg-champagne" aria-labelledby="hero-title">
      <div className="absolute inset-x-0 top-0 -z-10 h-[500px] lg:inset-0 lg:h-auto" aria-hidden="true">
        {slides.map((src, index) => (
          <img
            key={src}
            src={src}
            alt=""
            fetchPriority={index === 0 ? "high" : "auto"}
            className={`absolute inset-0 size-full object-cover object-[74%_center] transition-opacity duration-1000 ease-in-out lg:object-[center_35%] ${
              index === activeIndex ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-ivory via-ivory/10 to-transparent lg:bg-gradient-to-r lg:from-ivory/85 lg:via-ivory/30 lg:to-transparent" />
      </div>

      {/* Contrôle de pause : exigé dès qu'un contenu défile automatiquement. */}
      <button
        type="button"
        onClick={() => setPlaying((value) => !value)}
        aria-pressed={!playing}
        aria-label={playing ? "Mettre le diaporama en pause" : "Reprendre le diaporama"}
        className="absolute right-4 top-4 z-20 flex size-10 items-center justify-center rounded-full bg-ivory/80 text-brown shadow-soft backdrop-blur transition-colors hover:bg-gold hover:text-brown sm:right-6 sm:top-6"
      >
        <Icon name={playing ? "pause" : "play_arrow"} className="text-[20px]" />
      </button>

      <Container className="relative flex min-h-[700px] flex-col justify-end pb-14 pt-[380px] lg:min-h-[580px] lg:justify-center lg:py-10">
        <div className="max-w-[50rem]">
          <Reveal className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep">
            <span className="h-px w-10 bg-gold-deep/70" />
            Parfums &amp; encens
          </Reveal>
          <Reveal className="mb-6" delay={80}>
            <h1 id="hero-title" className="font-serif text-[3rem] font-bold leading-[1.1] text-brown sm:text-[4.8rem] lg:text-[5.8rem]">
              Là où la douceur<br/>devient senteur.
            </h1>
          </Reveal>
          <Reveal className="mt-6 max-w-md text-base leading-relaxed text-brown/80 sm:text-lg" delay={160} blur={false}>
            Découvrez MOLAABI, un univers dédié aux senteurs, à l'élégance et à l'art de sublimer votre intérieur. Des créations pensées pour éveiller vos sens et apporter une touche de douceur à chaque instant.
          </Reveal>
          <Reveal className="mt-9 flex flex-wrap items-center gap-4" delay={240}>
            <Button
              to={ROUTES.shop}
              variant="dark"
              size="lg"
              iconRight="arrow_forward"
              className="hover:bg-gold hover:text-brown"
            >
              Découvrir la collection
            </Button>
            <Button
              to={ROUTES.about}
              variant="dark"
              size="lg"
              className="hover:bg-gold hover:text-brown !px-4 underline-offset-8 hover:underline"
            >
              Notre histoire
            </Button>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}