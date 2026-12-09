import {
  Children,
  createElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/utils/cn";

type Direction = "up" | "down" | "left" | "right" | "fade" | "scale";

interface InViewOptions {
  threshold?: number;
  rootMargin?: string;
}

/**
 * Détecte l'entrée dans le viewport une seule fois.
 * Sans IntersectionObserver ou avec « reduced motion », le contenu est
 * immédiatement affiché : il ne reste jamais invisible.
 */
function useInView<T extends HTMLElement>({ threshold = 0.05, rootMargin = "0px 0px -6% 0px" }: InViewOptions = {}) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduced =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return { ref, inView };
}

interface RevealProps extends HTMLAttributes<HTMLElement> {
  /** Balise rendue, pour envelopper un bloc sans div supplémentaire inutile. */
  as?: ElementType;
  /** Décalage avant l'apparition (ms). */
  delay?: number;
  /** Sens du mouvement : montée (défaut), descente, gauche, droite, fondu ou zoom. */
  direction?: Direction;
  /** Flou léger au départ, retiré à l'apparition. Désactive pour les longs textes. */
  blur?: boolean;
  /**
   * Marge de la zone de détection. Par défaut le bas est réduit de 6 % pour
   * déclencher un peu avant l'entrée réelle. Un élément situé dans les 6 %
   * inférieurs de la page ne peut alors jamais être révélé (butée de
   * défilement) : passer "0px" pour les blocs de bas de page.
   */
  rootMargin?: string;
}

/**
 * Apparition au défilement : fondu + léger déplacement + flou, avec une
 * courbe d'accélération douce. Se déclenche une seule fois.
 */
export function Reveal({
  as = "div",
  className,
  children,
  delay = 0,
  direction = "up",
  blur = true,
  rootMargin = "0px 0px -6% 0px",
  style,
  ...rest
}: RevealProps) {
  const { ref, inView } = useInView<HTMLElement>({ rootMargin });

  return createElement(
    as,
    {
      ...rest,
      ref,
      className: cn("reveal", `reveal--${direction}`, blur && "reveal--blur", inView && "is-visible", className),
      style: {
        ...(style as CSSProperties | undefined),
        "--reveal-delay": `${delay}ms`,
      } as CSSProperties,
    },
    children,
  );
}

interface StaggeredRevealProps extends HTMLAttributes<HTMLElement> {
  /** Balise du conteneur (div, ul, ol, section…). */
  as?: ElementType;
  /** Intervalle entre deux enfants (ms). */
  staggerDelay?: number;
  /** Attente avant le premier enfant (ms). */
  initialDelay?: number;
  children: ReactNode;
  className?: string;
}

/**
 * Fait apparaître les enfants DIRECTS d'un conteneur en cascade au défilement.
 * Les enfants reçoivent uniquement une variable CSS d'index : aucun niveau
 * supplémentaire n'est introduit dans le DOM, donc grilles et listes gardent
 * exactement leur mise en page.
 */
export function StaggeredReveal({
  as = "div",
  staggerDelay = 90,
  initialDelay = 0,
  children,
  className,
  style,
  ...rest
}: StaggeredRevealProps) {
  const { ref, inView } = useInView<HTMLElement>();
  const count = Children.count(children);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const nodes = Array.from(node.children) as HTMLElement[];
    nodes.forEach((child, index) => child.style.setProperty("--reveal-index", String(index)));
    return () => nodes.forEach((child) => child.style.removeProperty("--reveal-index"));
  }, [count]);

  return createElement(
    as,
    {
      ...rest,
      ref,
      className: cn("reveal-stagger-container", inView && "is-visible", className),
      style: {
        ...(style as CSSProperties | undefined),
        "--reveal-step": `${staggerDelay}ms`,
        "--reveal-initial": `${initialDelay}ms`,
      } as CSSProperties,
    },
    children,
  );
}
