import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);

  // Le splash s'affiche pendant 4 secondes puis disparaît
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  // Verrouillage du scroll pendant l'affichage du splash
  useEffect(() => {
    if (!visible) return;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Chargement"
      aria-hidden={!visible}
      onClick={() => setVisible(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ivory"
    >
      {/* Classes statiques : Tailwind ne génère pas les classes construites dynamiquement
          (scale-${...}), le logo doit donc avoir sa taille réelle ici, sans transformation. */}
      <Logo tone="dark" size="xl" to={null} className="mx-auto" />
    </div>
  );
}