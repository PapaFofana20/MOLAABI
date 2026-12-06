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

// La piste défile de -50 % : elle est large comme son contenu (width: max-content
// dans le CSS) et contient deux groupes identiques, la fin de la translation
// retombe donc exactement sur le début du second groupe. Aucune largeur à
// mesurer, la boucle reste continue au redimensionnement comme au chargement
// des images.
// Chaque groupe répète les logos assez fois pour couvrir l'écran, jamais plus :
// Safari sur iPhone n'affiche pas correctement un élément animé de plus de
// 4096 px de large, la piste doit donc rester en dessous sur mobile et tablette
// (un motif de 4 logos ≈ 830 à 1650 px suffit jusqu'à 1535 px d'écran).
const units = 2;

function LogoGroup({ clone = false }: { clone?: boolean }) {
  return (
    <div className="flex shrink-0" aria-hidden={clone ? true : undefined}>
      {Array.from({ length: units }, (_, unit) => (
        <div key={unit} className={unit === 0 ? "flex shrink-0 items-center gap-10 pr-10 sm:gap-16 sm:pr-16 md:gap-20 md:pr-20" : "hidden shrink-0 items-center gap-10 pr-10 sm:gap-16 sm:pr-16 md:gap-20 md:pr-20 2xl:flex"}>
          {partners.map((partner) => (
            <img
              key={partner.name}
              src={partner.logo}
              alt={clone || unit > 0 ? "" : partner.name}
              decoding="async"
              draggable={false}
              className={cn(
                "w-auto shrink-0 object-contain opacity-70 transition-opacity duration-300 hover:opacity-100",
                partner.size
              )}
            />
          ))}
        </div>
      ))}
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

      {/* Pas de pause au survol : le défilement reste continu en toutes circonstances. */}
      <div className="marquee mt-12 select-none" role="group" aria-label="Logos de nos partenaires">
        <div className="marquee-track">
          <LogoGroup />
          <LogoGroup clone />
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-ivory to-transparent sm:w-28" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-ivory to-transparent sm:w-28" aria-hidden="true" />
      </div>
    </section>
  );
}
