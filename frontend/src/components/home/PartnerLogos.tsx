import { IMAGES } from "@/assets/images";
import { Container } from "@/components/ui/Container";
import { cn } from "@/utils/cn";

// Tailles par logo pour égaliser l'apparence visuelle.
// scale = multiplicateur de la hauteur de base (compense le ratio d'aspect).
// haske (4.8:1 très large) = 1.0 (référence)
// bankOfAfrica (2.9:1 large) = 1.15 (légèrement plus haut)
// sablux (1.6:1 haut) = 1.6 (beaucoup plus haut pour compenser)
// mitreli (1.1:1 carré) = 1.9 (le plus haut pour égaler la largeur visuelle)
const partners = [
  { name: "haské", logo: IMAGES.partners.haske, width: 1367, height: 284, scale: 1.0 },
  { name: "Sablux Immobilier", logo: IMAGES.partners.sablux, width: 1220, height: 759, scale: 1.6 },
  { name: "Mitrelli Energy", logo: IMAGES.partners.mitreli, width: 1219, height: 1089, scale: 1.9 },
  { name: "Groupe Bank of Africa", logo: IMAGES.partners.bankOfAfrica, width: 1530, height: 527, scale: 1.15 },
];

// Hauteur de base (mobile) — les scales s'appliquent dessus.
const BASE_HEIGHT = 80; // px (≈ h-20)

function getHeightClass(scale: number): string {
  const h = Math.round(BASE_HEIGHT * scale);
  const sm = Math.round(h * 1.3);
  const md = Math.round(h * 1.6);
  const lg = Math.round(h * 1.8);
  return `h-[${h}px] sm:h-[${sm}px] md:h-[${md}px] lg:h-[${lg}px]`;
}

// Deux groupes identiques défilent en continu. La piste a la largeur de l'écran
// (jamais celle de son contenu) et recule exactement d'un groupe, en pixels :
// la fin de la translation retombe sur le début du second groupe. Aucune largeur
// à mesurer, donc rien ne peut déraper au chargement des images, au redimensionnement
// ou sur un navigateur qui gère mal les très larges éléments animés (Safari sur iPhone).
function LogoGroup({ clone = false }: { clone?: boolean }) {
  return (
    <div className="marquee-group" aria-hidden={clone ? true : undefined}>
      {partners.map((partner) => (
        <div key={partner.name} className="marquee-cell">
          <img
            src={partner.logo}
            alt={clone ? "" : partner.name}
            width={partner.width}
            height={partner.height}
            decoding="async"
            draggable={false}
            className={cn(
              "w-auto shrink-0 object-contain opacity-70 transition-opacity duration-300 hover:opacity-100",
              getHeightClass(partner.scale)
            )}
          />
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
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-ivory to-transparent sm:w-28" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-ivory to-transparent sm:w-28" aria-hidden="true" />
      </div>
    </section>
  );
}
