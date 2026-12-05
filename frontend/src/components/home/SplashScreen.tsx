import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, []);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-ivory flex items-center justify-center transition-opacity duration-1000 ease-in-out pointer-events-auto ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className={`transition-all duration-1000 ease-out ${
          visible
            ? "opacity-100 scale-150 origin-center"
            : "opacity-0 scale-130 origin-center"
        }`}
      >
        <Logo tone="dark" size="lg" to={null} className="mx-auto" />
      </div>
    </div>
  );
}
