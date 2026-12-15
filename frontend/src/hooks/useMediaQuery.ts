import { useEffect, useState } from "react";

/**
 * Suit une media query CSS et se met à jour au redimensionnement.
 *
 * La valeur initiale est lue de façon synchrone (`matchMedia`), donc le
 * premier rendu est déjà correct : pas de flash « desktop » sur mobile.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}
