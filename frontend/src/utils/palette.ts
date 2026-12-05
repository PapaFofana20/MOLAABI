/**
 * Miroir TypeScript des design tokens définis dans `src/index.css`.
 * Utilisé uniquement là où une valeur CSS ne peut pas être référencée
 * (ex. attributs SVG des graphiques Recharts).
 */
export const PALETTE = {
  ivory: "#F7F3EA",
  champagne: "#E8DDCC",
  gold: "#DCAF1B",
  goldDeep: "#B89012",
  brown: "#3B3028",
} as const;
