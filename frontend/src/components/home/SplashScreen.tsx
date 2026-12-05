import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [finished, setFinished] = useState(false);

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
    const timer = window.setTimeout(() => setFinished(true), 1000);
    return () => window.clearTimeout(timer);
  }, [visible, finished]);

  if (finished) return null;

  return (
    <div
      role="status"
      aria-label="Chargement"
      aria-hidden={!visible}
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
