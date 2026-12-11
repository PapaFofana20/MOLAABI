import type { CSSProperties } from "react";
import { IMAGES } from "@/assets/images";
import { Container } from "@/components/ui/Container";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { cn } from "@/utils/cn";

const partners = [
  { name: "haské", logo: IMAGES.partners.haske, width: 895, height: 186 },
  { name: "Sablux Immobilier", logo: IMAGES.partners.sablux, width: 518, height: 322 },
  { name: "Mitrelli Energy", logo: IMAGES.partners.mitreli, width: 432, height: 386 },
  { name: "Groupe Bank of Africa", logo: IMAGES.partners.bankOfAfrica, width: 697, height: 240 },
];

// Égaliser la HAUTEUR ne suffit pas : un logo très large (haské, 4.8:1) occupe
// alors 4× plus de surface qu'un logo carré (Mitrelli, 1.1:1) et paraît donc
// beaucoup plus grand. On égalise la SURFACE affichée (largeur × hauteur),
// qui est ce qui donne l'impression visuelle de "même taille".
// `square` est le côté d'un logo carré hypothétique à chaque breakpoint :
// pour un logo de ratio r, hauteur = square / √r (donc surface = square²).
// Mobile : logos agrandis (104 au lieu de 78) et gouttière réduite à 40 px.
const MOBILE_SQUARE = 104;
const MOBILE_GAP = 40;
const SIZES = [
  { cssVar: "--logo-h", square: MOBILE_SQUARE },
  { cssVar: "--logo-h-sm", square: 112 },
  { cssVar: "--logo-h-md", square: 120 },
  { cssVar: "--logo-h-lg", square: 136 },
] as const;

function logoHeight(ratio: number, square: number): number {
  return Math.round(square / Math.sqrt(ratio));
}

function logoStyle(width: number, height: number): CSSProperties {
  const ratio = width / height;
  const style: Record<string, string> = {};
  for (const { cssVar, square } of SIZES) {
    style[cssVar] = `${logoHeight(ratio, square)}px`;
  }
  return style as CSSProperties;
}

function cellStyle(width: number, height: number): CSSProperties {
  // Sur mobile, chaque cellule épouse son logo + une gouttière identique :
  // l'écart entre deux logos est donc le même partout, et réduit.
  const ratio = width / height;
  const mobileWidth = Math.round(logoHeight(ratio, MOBILE_SQUARE) * ratio);
  return { "--cell": `${mobileWidth + MOBILE_GAP}px` } as CSSProperties;
}

// Largeur d'un groupe sur mobile = somme des cellules + padding gauche (8vw).
// Les deux groupes sont identiques pour boucler sans saut visuel.
const MOBILE_PADDING_LEFT_VW = 8;
const MOBILE_GROUP_WIDTH = (() => {
  const cellsWidth = partners.reduce((total, partner) => {
    const ratio = partner.width / partner.height;
    return total + Math.round(logoHeight(ratio, MOBILE_SQUARE) * ratio) + MOBILE_GAP;
  }, 0);
  // 8vw à 375px = 30px ; on arrondit au px pour la keyframe CSS.
  const paddingLeftPx = Math.round(375 * MOBILE_PADDING_LEFT_VW / 100);
  return cellsWidth + paddingLeftPx;
})();

// Deux groupes identiques défilent en continu. La piste a la largeur de l'écran
// (jamais celle de son contenu) et recule exactement d'un groupe, en pixels :
// la fin de la translation retombe sur le début du second groupe. Aucune largeur
// à mesurer, donc rien ne peut déraper au chargement des images, au redimensionnement
// ou sur un navigateur qui gère mal les très larges éléments animés (Safari sur iPhone).
function LogoGroup({ clone = false }: { clone?: boolean }) {
  return (
    <div className={cn("marquee-group", "pl-[8vw]")} aria-hidden={clone ? true : undefined}>
      {partners.map((partner) => (
        <div key={partner.name} className="marquee-cell" style={cellStyle(partner.width, partner.height)}>
          <img
            src={partner.logo}
            alt={clone ? "" : partner.name}
            width={partner.width}
            height={partner.height}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            draggable={false}
            className="partner-logo shrink-0 object-contain opacity-70 transition-opacity duration-300 hover:opacity-100"
            style={logoStyle(partner.width, partner.height)}
          />
        </div>
      ))}
    </div>
  );
}

export function PartnerLogos() {
  return (
    <section className="border-y border-gold/25 bg-ivory py-16 sm:py-20" aria-labelledby="partners-title">
      <Container>
        <StaggeredReveal as="div" className="text-center" staggerDelay={110}>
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
        </StaggeredReveal>
      </Container>

      {/* Pas de pause au survol : le défilement reste continu en toutes circonstances. */}
      <Reveal
        as="div"
        className="marquee mt-12 select-none"
        delay={160}
        blur={false}
        style={{ "--shift-mobile": `-${MOBILE_GROUP_WIDTH}px` } as CSSProperties}
        role="group"
        aria-label="Logos de nos partenaires"
      >
        <div className="marquee-track">
          <LogoGroup />
          <LogoGroup clone />
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-ivory to-transparent sm:w-28" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-ivory to-transparent sm:w-28" aria-hidden="true" />
      </Reveal>
    </section>
  );
}
