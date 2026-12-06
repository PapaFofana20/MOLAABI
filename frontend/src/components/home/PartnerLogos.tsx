import { IMAGES } from "@/assets/images";
import { Container } from "@/components/ui/Container";
import { cn } from "@/utils/cn";

// Hauteurs ajustées par logo : leur densité visuelle diffère (lettrage large,
// monogramme compact, etc.), l'objectif est une impression de taille homogène.
// Mobile first: plus grands sur mobile, encore plus grands sur desktop.
const partners = [
  { name: "haské", logo: IMAGES.partners.haske, size: "h-12 sm:h-14 md:h-16" },
  { name: "Sablux Immobilier", logo: IMAGES.partners.sablux, size: "h-20 sm:h-24 md:h-28" },
  { name: "Mitrelli Energy", logo: IMAGES.partners.mitreli, size: "h-22 sm:h-28 md:h-32" },
  { name: "Groupe Bank of Africa", logo: IMAGES.partners.bankOfAfrica, size: "h-18 sm:h-20 md:h-24" },
];

// Deux groupes identiques défilent en continu. Le mouvement de -50 % correspond
// exactement à un groupe : la boucle est donc parfaitement continue, sans mesure
// ni calcul de largeur (et reste correcte au redimensionnement comme au chargement
// des images). 4 répétitions par groupe suffisent à remplir les écrans les plus larges.
const repetitions = 4;

function LogoSequence({ clone = false }: { clone?: boolean }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-10 pr-10 sm:gap-16 sm:pr-16 md:gap-20 md:pr-20",
        clone && "marquee-clone"
      )}
      aria-hidden={clone ? true : undefined}
    >
      {Array.from({ length: repetitions }, (_, repetition) =>
        partners.map((partner) => (
          <img
            key={`${partner.name}-${repetition}`}
            src={partner.logo}
            alt={clone || repetition > 0 ? "" : partner.name}
            decoding="async"
            className={cn(
              "w-auto object-contain opacity-70 transition duration-500 ease-out hover:scale-105 hover:opacity-100",
              partner.size
            )}
          />
        ))
      )}
    </div>
  );
}

export function PartnerLogos() {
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

      <div className="relative mt-12 overflow-hidden select-none" role="group" aria-label="Logos de nos partenaires">
        <div className="marquee-track flex w-max">
          <LogoSequence />
          <LogoSequence clone />
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-ivory to-transparent sm:w-32" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-ivory to-transparent sm:w-32" aria-hidden="true" />
      </div>
    </section>
  );
}
