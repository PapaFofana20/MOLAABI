import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [scrollLocked, setScrollLocked] = useState(true);

  // Verrouillage du scroll pendant l'affichage du splash
  useEffect(() => {
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [scrollLocked]);

  // Le splash reste toujours affiché - pas de temporisateur de disparition
  // Le stockage session est supprimé pour éviter tout plantage lié au stockage
  // Le splash s'affiche toujours, à chaque fois, sans exception

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Chargement"
      aria-hidden={false}
      onClick={() => setVisible(false)}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-ivory transition-opacity duration-1000 ease-in-out pointer-events-auto opacity-100`}
    >
      <div
        className={`origin-center transition-all duration-1000 ease-out scale-150 opacity-100`}
      >
        <Logo tone="dark" size="lg" to={null} className="mx-auto" />
      </div>
    </div>
  );
}
