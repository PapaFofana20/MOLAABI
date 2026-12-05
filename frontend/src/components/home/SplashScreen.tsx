import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) {
      const t = window.setTimeout(() => setFinished(true), 1000);
      return () => window.clearTimeout(t);
    }
  }, [visible]);

  if (!mounted) return null;
  if (finished) return null;

  return (
    <div
      role="status"
      aria-label="Chargement"
      aria-hidden={!visible}
      className={`fixed inset-0 z-50 bg-ivory flex items-center justify-center transition-opacity duration-1000 ease-in-out ${
        visible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div
        className={`transition-all duration-1000 ease-out ${
          visible ? "opacity-100 scale-150 origin-center" : "opacity-0 scale-130 origin-center"
        }`}
      >
        <Logo tone="dark" size="lg" to={null} className="mx-auto" />
      </div>
    </div>
  );
}
