import { BRAND_NAME, ROUTES } from "@/utils/constants";

/** Titre de l'onglet pour les pages fixes (l'accueil n'affiche que la marque). */
const PAGE_LABELS: Record<string, string> = {
  [ROUTES.home]: "",
  [ROUTES.shop]: "Boutique",
  [ROUTES.customCoffret]: "Coffrets personnalisés",
  [ROUTES.about]: "À propos",
  [ROUTES.contact]: "Contact",
  [ROUTES.cart]: "Panier",
  [ROUTES.checkout]: "Commande",
  [ROUTES.privacy]: "Politique de Confidentialité",
  [ROUTES.terms]: "Conditions Générales de Vente",
  [ROUTES.admin.login]: "Connexion",
  [ROUTES.admin.dashboard]: "Tableau de bord",
  [ROUTES.admin.products]: "Produits",
  [ROUTES.admin.categories]: "Catégories",
  [ROUTES.admin.newProduct]: "Nouveau produit",
  [ROUTES.admin.orders]: "Commandes",
  [ROUTES.admin.customers]: "Clients",
  [ROUTES.admin.inventory]: "Stocks",
  [ROUTES.admin.analytics]: "Statistiques",
  [ROUTES.admin.settings]: "Paramètres",
  [ROUTES.admin.administrateurs]: "Administrateurs",
};

/** Assemble le titre affiché dans l'onglet du navigateur. */
export const formatPageTitle = (label: string): string => (label ? `${BRAND_NAME} — ${label}` : BRAND_NAME);

/**
 * Libellé d'une page d'après son chemin.
 * Les pages à paramètre (produit, commande) reçoivent un intitulé générique
 * que `DocumentTitle` affine quand il connaît l'élément affiché.
 */
export function getPageLabel(pathname: string): string {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path in PAGE_LABELS) return PAGE_LABELS[path];

  if (path.startsWith("/produit/")) return "Produit";
  if (path.startsWith("/categorie/")) return "Collection";
  if (path.startsWith("/commande/confirmation/")) return "Commande confirmée";
  // /commande/<numero>/recu : sans cette branche, l'onglet affichait
  // « Page introuvable » sur un reçu pourtant valide.
  if (/^\/commande\/[^/]+\/recu$/.test(path)) return "Reçu";
  if (path.startsWith("/admin/commandes/")) return "Commande";
  if (path.startsWith("/admin/produits/")) return "Produit";

  return "Page introuvable";
}
