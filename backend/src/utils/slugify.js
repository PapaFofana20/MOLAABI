/**
 * Génère un slug URL-safe à partir d'un texte libre.
 * Aligné sur la même logique que le frontend (utils/helpers.ts → slugify).
 */
export function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}
