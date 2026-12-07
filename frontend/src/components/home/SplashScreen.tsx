import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

type Phase = "visible" | "fading" | "hidden";

export function SplashScreen() {
  const [phase, setPhase] = useState<Phase>("visible");

  // Le splash s'affiche pendant 4 secondes, puis s'efface progressivement.
  useEffect(() => {
    const timer = window.setTimeout(() => setPhase("fading"), 4000);
    return () => window.clearTimeout(timer);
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
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-ivory transition-opacity duration-1000 ease-in-out ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Classes statiques : Tailwind ne génère pas les classes construites dynamiquement
          (scale-${...}), le logo doit donc avoir sa taille réelle ici, sans transformation. */}
      <Logo tone="dark" size="xl" to={null} className="mx-auto" />
    </div>
  );
}
