import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * Piège de focus pour les surfaces modales (dialog, menu mobile, recherche).
 *
 * Sans lui, un utilisateur au clavier continue de tabuler dans la page
 * « derrière » un panneau pourtant annoncé `aria-modal`. Le focus est rendu à
 * l'élément déclencheur à la fermeture, et Échap ferme la surface.
 *
 * `onClose` est gardé dans une ref : une fonction inline recréée à chaque rendu
 * du parent ne relance donc pas l'effet (et ne rejoue pas la mise au focus).
 */
export function useFocusTrap(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    const previous = document.activeElement as HTMLElement | null;

    // Focus initial : premier élément interactif, sinon le conteneur lui-même.
    const initial = container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? container;
    const focusTimer = window.setTimeout(() => initial?.focus?.(), 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !container) return;

      const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (node) => !node.hasAttribute("disabled") && node.getAttribute("aria-hidden") !== "true",
      );
      if (nodes.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const current = document.activeElement;

      if (event.shiftKey && (current === first || !container.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !container.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown, true);
      previous?.focus?.();
    };
  }, [active, containerRef]);
}
