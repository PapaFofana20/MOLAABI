import { IMAGES } from "@/assets/images";
import { Container } from "@/components/ui/Container";
import { useEffect, useRef, useState } from "react";

// Hauteurs ajustées par logo : leur densité visuelle diffère (lettrage large,
// monogramme compact, etc.), l'objectif est une impression de taille homogène.
// Mobile first: plus grands sur mobile, encore plus grands sur desktop.
const partners = [
  { name: "haské", logo: IMAGES.partners.haske, size: "h-12 sm:h-14 md:h-16" },
  { name: "Sablux Immobilier", logo: IMAGES.partners.sablux, size: "h-20 sm:h-24 md:h-28" },
  { name: "Mitrelli Energy", logo: IMAGES.partners.mitreli, size: "h-22 sm:h-28 md:h-32" },
  { name: "Groupe Bank of Africa", logo: IMAGES.partners.bankOfAfrica, size: "h-18 sm:h-20 md:h-24" },
];

// Duplique les partenaires pour créer un défilement infini sans point de rupture visible.
// Plus il y a de logos, plus l'animation est fluide et le point de raccord est imperceptible.
// 32 répétitions par séquence = 128 logos par séquence, suffisamment pour masquer toute imperfection d'alignement.
const partnersCount = 32; // Nombre de répétitions par séquence

export function PartnerLogos() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [computedWidth, setComputedWidth] = useState(0);
  const widthRef = useRef(computedWidth);

  useEffect(() => {
    let mounted = true;

    // Fonction pour mesurer la largeur d'une séquence de logos
    const measureWidth = () => {
      if (!containerRef.current) return;

      const innerDiv = containerRef.current;
      const logos = innerDiv.querySelectorAll("img");

      // On ne procède que si les images ont chargé leurs dimensions naturelles
      if (logos.length === 0) return;

      // Vérifier qu'on a suffisamment de logos (au moins 2 séquences × 4 logos = 8)
      if (logos.length < partners.length * 2) {
        // Pas assez de logos, réessayer dans 50ms
        const retryId = setTimeout(measureWidth, 50);
        return;
      }

      // Prenons les 4 premiers logos (la séquence de base avant le clonage)
      const baseLogos = Array.from(logos).slice(0, partners.length);

      // Calcul de la largeur totale: logos + espaces entre eux
      let width = 0;

      baseLogos.forEach((img, i) => {
        const rect = img.getBoundingClientRect();
        // Utiliser naturalWidth si rect.width est 0 (image pas encore rendue)
        const logoWidth =
          rect.width > 0 ? rect.width : img.naturalWidth || rect.width;
        width += logoWidth;

        // Ajouter l'espace qui suit ce logo (sauf pour le dernier)
        if (i < baseLogos.length - 1) {
          const nextRect = baseLogos[i + 1].getBoundingClientRect();
          const space = logoWidth > 0 ? nextRect.left - rect.right : 0;
          width += space;
        }
      });

      // Stocker le résultat seulement si le composant est toujours monté
      if (mounted) {
        widthRef.current = width;
        setComputedWidth(width);
        // Mettre à jour la variable CSS seulement si on a une largeur valide
        if (width > 0) {
          document.documentElement.style.setProperty(
            "--marquee-distance",
            `${width}px`
          );
        }
      }
    };

    // Démarrer la mesure après un court délai pour laisser les images charger
    const timeoutId = setTimeout(measureWidth, 100);

    // Nettoyage du timeout au démontage du composant
    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, []); // Dépendances vides = s'exécute une fois au montage

  // Si la largeur n'est pas encore calculée, on applique une valeur par défaut
  // et on relaie le calcul après un petit délai
  useEffect(() => {
    if (computedWidth > 0) return;

    // Attendre que les images soient présentes dans le DOM
    const checkId = setTimeout(() => {
      if (computedWidth > 0) return;
      // Dernier recours : estimer la largeur basée sur le nombre de partenaires
      const estimatedWidth = partners.length * 120; // estimation moyenne
      widthRef.current = estimatedWidth;
      setComputedWidth(estimatedWidth);
      document.documentElement.style.setProperty(
        "--marquee-distance",
        `${estimatedWidth}px`
      );
    }, 500);

    return () => clearTimeout(checkId);
  }, [computedWidth]);

  return (
    <section className="border-y border-gold/25 bg-ivory py-16 sm:py-20" aria-labelledby="partners-title">
      <Container className="text-center">
        <p className="mb-5 flex items-center justify-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep">
          <span className="h-px w-10 bg-gold-deep/70" />
          Partenaires & confiance
          <span className="h-px w-10 bg-gold-deep/70" />
        </p>
        <h2 id="partners-title" className="font-serif text-4xl font-normal leading-tight text-brown sm:text-5xl">
          Ils nous font confiance
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-brown/75">
          De la banque à l&apos;immobilier, des groupes qui partagent notre exigence choisissent MOLAABI pour offrir à leurs clients
          et à leurs équipes une expérience sensorielle singulière. Une confiance qui se construit dans le détail, jour après jour.
        </p>
      </Container>

      <div className="relative mt-12 overflow-hidden" role="group" aria-label="Logos de nos partenaires">
        <div className="flex w-full relative" style={{ '--marquee-distance': computedWidth > 0 ? `${computedWidth}px` : '0px' }}>
          <div className="flex w-full animate-marquee items-center gap-10 sm:gap-16 md:gap-20" ref={containerRef}>
            {/* Première séquence : logos répétés pour un défilement infini */}
            {Array.from({ length: partnersCount }, (_, i) =>
              partners.map((partner) => (
                <img
                  key={`${partner.name}-${i}`}
                  src={partner.logo}
                  alt={partner.name}
                  decoding="async"
                  className={`w-auto object-contain opacity-70 ${partner.size}`}
                />
              ))
            )}
            {/* Deuxième séquence : même chose, crée la boucle fluide */}
            {Array.from({ length: partnersCount }, (_, i) =>
              partners.map((partner) => (
                <img
                  key={`${partner.name}-clone-${i}`}
                  src={partner.logo}
                  alt=""
                  decoding="async"
                  className={`w-auto object-contain opacity-70 ${partner.size}`}
                />
              ))
            )}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-ivory to-transparent sm:w-32" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-ivory to-transparent sm:w-32" aria-hidden="true" />
      </div>
    </section>
  );
}