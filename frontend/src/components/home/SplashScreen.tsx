import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/helpers";

type Phase = "visible" | "fading" | "hidden";

/**
 * Écran d'ouverture.
 *
 * Il doit s'afficher à CHAQUE chargement de page, y compris après un
 * rechargement (F5). Une précédente version le désactivait via un drapeau
 * `sessionStorage` : or `sessionStorage` survit au rechargement, donc le
 * splash disparaissait dès la deuxième visite et ne revenait qu'en fermant
 * l'onglet. Comportement voulu ici : toujours afficher.
 *
 * Le fond est une tuile d'arches concentriques imbriquées, répétée sur
 * ivoire : des contours dorés très fins, dans les seules teintes de
 * la charte. Le logo reste au premier plan sur un halo ivoire, qui efface
 * les arches juste derrière lui : le décor ne passe jamais par-dessus,
 * le logo reste net et lisible.
 *
 * Le splash reste décoratif : il n'empêche jamais l'accès au contenu, se
 * ferme au clic, et respecte `prefers-reduced-motion` en s'effaçant sans
 * transition.
 */
export function SplashScreen() {
  const [phase, setPhase] = useState<Phase>("visible");

  // Le splash s'affiche pendant 2,5 secondes, puis s'efface progressivement.
  // (4 s bloquaient l'accès au contenu à chaque visite.)
  useEffect(() => {
    if (phase === "hidden") return;
    const timer = window.setTimeout(() => setPhase("fading"), 2500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fermeture au clavier (Échap, Entrée, Espace) : le splash ne doit jamais
  // être franchissable uniquement à la souris.
  useEffect(() => {
    if (phase !== "visible") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setPhase("fading");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [phase]);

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
      {/* Tuile d'arches concentriques répétée sur tout l'écran, avec un
          léger mouvement lent. Le halo ivoire ci-dessous garde le logo
          lisible. */}
      <div className="splash-line pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Diaphragme champagne sur les bords : cadre la scène sans la fermer. */}
      <div className="splash-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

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
