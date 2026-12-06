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
      className={`fixed inset-0 z-50 flex items-center justify-center bg-ivory transition-opacity duration-500 ease-in-out pointer-events-auto opacity-${visible ? "100" : "0"}` }
    >
      <div
        className={`origin-center transition-all duration-500 ease-out scale-${visible ? "200" : "150"} opacity-${visible ? "100" : "0"}`}
      >
        <Logo tone="dark" size="lg" to={null} className="mx-auto" />
      </div>
    </div>
  );
}