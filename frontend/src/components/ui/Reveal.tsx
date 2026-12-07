import { createElement, useEffect, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

interface RevealProps extends HTMLAttributes<HTMLElement> {
  /** Balise rendue, pour envelopper une section sans ajouter de div supplémentaire. */
  as?: ElementType;
  /** Décalage en ms pour une apparition légèrement en cascade. */
  delay?: number;
}

/**
 * Apparition douce au défilement : l'élément reste discret jusqu'à son entrée
 * dans le viewport, puis se révèle une seule fois. Respecte les préférences
 * de mouvement réduit et fonctionne même sans IntersectionObserver.
 */
export function Reveal({ as = "div", className, children, delay = 0, style, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return createElement(
    as,
    {
      ...rest,
      ref,
      className: cn("reveal", visible && "is-visible", className),
      style: {
        ...(style as CSSProperties | undefined),
        ...(delay ? ({ transitionDelay: `${delay}ms` } as CSSProperties) : {}),
      },
    },
    children,
  );
}
