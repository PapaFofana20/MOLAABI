import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { collectionBySlug } from "@/data/collections";
import { useProducts } from "@/hooks/useProducts";
import { ROUTES } from "@/utils/constants";
import { formatPageTitle, getPageLabel } from "@/utils/pageTitle";

const PAGE_DESCRIPTIONS: Record<string, string> = {
  [ROUTES.home]:
    "MOLAABI — Maison de parfums de luxe, encens naturels et rituels parfumés à Dakar, Sénégal. Livraison à Dakar et dans toutes les régions.",
  [ROUTES.shop]:
    "Découvrez la boutique MOLAABI : parfums d'exception, encens, encensoirs artisanaux, coffrets et parfums d'intérieur livrés au Sénégal.",
  [ROUTES.customCoffret]:
    "Composez votre coffret MOLAABI sur mesure : choisissez librement vos parfums, encens et objets parmi les produits disponibles.",
  [ROUTES.about]:
    "Découvrez l'histoire de MOLAABI, maison sénégalaise dédiée aux parfums raffinés, aux encens nobles et à l'art du luxe discret.",
  [ROUTES.contact]:
    "Contactez MOLAABI ou visitez notre showroom à Liberté 6 Extension, Dakar. Tél : (+221) 77 592 38 76 — contact@molaabi.com.",
  [ROUTES.privacy]:
    "Politique de confidentialité de MOLAABI conformément à la loi sénégalaise n° 2008-12 sur la protection des données personnelles.",
  [ROUTES.terms]:
    "Conditions Générales de Vente de MOLAABI applicables aux commandes en ligne et livraisons au Sénégal.",
};

function setMetaTag(attr: "name" | "property", key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Met à jour le titre, la méta-description, Open Graph et les directives robots à chaque changement de page. */
export function DocumentTitle() {
  const { pathname } = useLocation();
  const { getBySlug, getById } = useProducts();

  const segments = pathname.split("/").filter(Boolean);
  const product = segments[0] === "produit" && segments[1] ? getBySlug(segments[1]) : undefined;
  const collection =
    segments[0] === "categorie" && segments[1] ? collectionBySlug(segments[1]) : undefined;

  const label = product
    ? product.name
    : collection
      ? collection.title
      : segments[0] === "admin" && segments[1] === "produits" && segments[2] && segments[2] !== "nouveau"
        ? getById(segments[2])?.name ?? getPageLabel(pathname)
        : getPageLabel(pathname);

  const title = formatPageTitle(label);
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const description =
    product?.shortDescription ||
    collection?.description ||
    PAGE_DESCRIPTIONS[normalizedPath] ||
    "MOLAABI — Parfums de luxe, encens et rituels parfumés à Dakar, Sénégal.";

  const isNoIndex =
    normalizedPath.startsWith("/admin") ||
    normalizedPath === ROUTES.cart ||
    normalizedPath.startsWith(ROUTES.checkout) ||
    (product !== undefined && product.status !== "published");

  useEffect(() => {
    document.title = title;
    setMetaTag("name", "description", description);
    setMetaTag("name", "robots", isNoIndex ? "noindex, nofollow" : "index, follow");
    setMetaTag("property", "og:title", title);
    setMetaTag("property", "og:description", description);
  }, [title, description, isNoIndex]);

  return null;
}
