/**
 * Génère un slug URL-safe à partir d'un texte libre.
 * Limité à 120 caractères : même borne que la regex de lecture
 * (validateParams.js) et que productSchema.slug.
 */
export function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}
