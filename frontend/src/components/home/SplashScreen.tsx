import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/helpers";

type Phase = "visible" | "fading" | "hidden";

/**
 * Tuile du motif de fond. Dimensions et pas des diagonales sont multiples
 * l'un de l'autre : le raccord entre deux tuiles est donc invisible.
 */
const MOTIF_TILE = 240;
const MOTIF_STEP = 60;

/** Décalages des diagonales, de part et d'autre de la tuile : les traits qui
 *  sortent du cadre réapparaissent au bord opposé, sans couture. */
const MOTIF_OFFSETS = Array.from(
  { length: 17 },
  (_, index) => -MOTIF_TILE + index * MOTIF_STEP,
);

/** Losanges dorés posés aux croisements de la trame, en quinconce. */
const MOTIF_DIAMONDS = [
  [60, 60],
  [180, 60],
  [60, 180],
  [180, 180],
] as const;

/**
 * Fond du splash : une trame de diagonales croisées inspirée du tissu de
 * référence.
 *
 * Le motif reste volontairement très discret — champagne sur ivoire, avec
 * quelques losanges dorés — pour habiller l'écran sans jamais concurrencer
 * le logo. Aucune couleur hors charte n'est introduite : tout dérive de
 * l'ivoire, du champagne et de l'or, en variations d'opacité uniquement.
 */
function SplashMotif() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg className="splash-motif absolute inset-0 h-full w-full" focusable="false">
        <defs>
          <pattern
            id="molaabi-splash-motif"
            width={MOTIF_TILE}
            height={MOTIF_TILE}
            patternUnits="userSpaceOnUse"
          >
            {/* Trame : deux familles de diagonales croisées. */}
            <g className="stroke-champagne" strokeWidth={1} opacity={0.9} fill="none">
              {MOTIF_OFFSETS.map((offset) => (
                <line
                  key={`montante-${offset}`}
                  x1={0}
                  y1={offset}
                  x2={MOTIF_TILE}
                  y2={offset + MOTIF_TILE}
                />
              ))}
              {MOTIF_OFFSETS.map((offset) => (
                <line
                  key={`descendante-${offset}`}
                  x1={0}
                  y1={offset}
                  x2={MOTIF_TILE}
                  y2={offset - MOTIF_TILE}
                />
              ))}
            </g>

            {/* Losanges dorés : un clin d'œil à l'or du logo, très estompé. */}
            <g className="stroke-gold" strokeWidth={1} opacity={0.25} fill="none">
              {MOTIF_DIAMONDS.map(([x, y]) => (
                <path
                  key={`losange-${x}-${y}`}
                  d={`M${x} ${y - 16}L${x + 16} ${y}L${x} ${y + 16}L${x - 16} ${y}Z`}
                />
              ))}
            </g>
            <g className="stroke-gold-deep" strokeWidth={1} opacity={0.18} fill="none">
              {MOTIF_DIAMONDS.map(([x, y]) => (
                <path
                  key={`losange-interne-${x}-${y}`}
                  d={`M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}Z`}
                />
              ))}
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#molaabi-splash-motif)" />
      </svg>

      {/* Diaphragme champagne sur les bords : cadre la scène sans la fermer. */}
      <div className="splash-vignette absolute inset-0" />
    </div>
  );
}

/**
 * Écran d'ouverture.
 *
 * Il doit s'afficher à CHAQUE chargement de page, y compris après un
 * rechargement (F5). Une précédente version le désactivait via un drapeau
 * `sessionStorage` : or `sessionStorage` survit au rechargement, donc le
 * splash disparaissait dès la deuxième visite et ne revenait qu'en fermant
 * l'onglet. Comportement voulu ici : toujours afficher.
 *
 * Le fond reprend les motifs du tissu de référence (diagonales croisées et
 * losanges) dans les seules teintes de la charte. Le logo reste au premier
 * plan sur un halo ivoire, qui efface le motif juste derrière lui : le motif
 * ne passe jamais par-dessus, le logo reste net et lisible.
 *
 * Le splash reste décoratif : il n'empêche jamais l'accès au contenu, se
 * ferme au clic, et respecte `prefers-reduced-motion` en s'effaçant sans
 * transition.
 */
export function SplashScreen() {
  const [phase, setPhase] = useState<Phase>("visible");

  // Le splash s'affiche pendant 4 secondes, puis s'efface progressivement.
  useEffect(() => {
    if (phase === "hidden") return;
    const timer = window.setTimeout(() => setPhase("fading"), 4000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // On ne démonte l'écran qu'une fois le fondu terminé.
  useEffect(() => {
    if (phase !== "fading") return;
    const timer = window.setTimeout(() => setPhase("hidden"), 1000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Verrouillage du scroll jusqu'à la disparition complète du splash.
  useEffect(() => {
    if (phase === "hidden") return;
    lockBodyScroll();
    document.documentElement.style.overflow = "hidden";
    return () => {
      unlockBodyScroll();
      document.documentElement.style.overflow = "";
    };
  }, [phase]);

  if (phase === "hidden") return null;

  return (
    <div
      role="status"
      aria-label="Chargement"
      aria-hidden={phase === "fading"}
      onClick={() => setPhase("fading")}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-ivory transition-opacity duration-1000 ease-in-out ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <SplashMotif />

      {/* Le halo épouse la taille du logo : il couvre exactement la zone du
          logo et fond doucement vers le motif, quelle que soit la taille
          d'écran. Les classes de taille du logo restent statiques (Tailwind
          ne génère pas les classes construites dynamiquement). */}
      <div className="relative z-10 inline-flex animate-fade-in">
        <span className="splash-logo-halo" aria-hidden="true" />
        <Logo tone="dark" size="xl" to={null} className="relative" />
      </div>
    </div>
  );
}
