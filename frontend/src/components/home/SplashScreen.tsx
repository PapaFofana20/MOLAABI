import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

const SPLASH_KEY = "molaabi:splash-seen";

export function SplashScreen() {
  const alreadySeen = typeof sessionStorage !== "undefined" && sessionStorage.getItem(SPLASH_KEY) === "1";
  const [visible, setVisible] = useState(!alreadySeen);
  const [finished, setFinished] = useState(alreadySeen);

  // Le scroll reste bloqué jusqu'au retrait complet du splash (3 s + 1 s de fondu).
  useEffect(() => {
    if (finished) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [finished]);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(timer);
  }, [visible]);

  useEffect(() => {
    if (visible || finished) return;
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {
        /* stockage indisponible */
      }
      setFinished(true);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [visible, finished]);

  if (finished) return null;

  return (
    <div
      role="status"
      aria-label="Chargement"
      aria-hidden={!visible}
      onClick={() => setVisible(false)}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-ivory transition-opacity duration-1000 ease-in-out ${
        visible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div
        className={`origin-center transition-all duration-1000 ease-out ${
          visible ? "scale-150 opacity-100" : "scale-130 opacity-0"
        }`}
      >
        <Logo tone="dark" size="lg" to={null} className="mx-auto" />
      </div>
    </div>
  );
}
