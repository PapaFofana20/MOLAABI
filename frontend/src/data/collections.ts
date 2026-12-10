import { IMAGES } from "@/assets/images";
import { ROUTES } from "@/utils/constants";

/** Sous-catégorie éditoriale d'une collection de la page d'accueil. */
export interface CollectionSubcategory {
  title: string;
  description: string;
  /** Symbole Material affiché dans l'arche (remplacé par le visuel s'il y en a un). */
  icon: string;
  /** Visuel de l'arche ; sans image, l'arche garde l'icône et le motif textile. */
  image?: string;
  /** Zoom appliqué au visuel dans l'arche (1 = cadrage d'origine). */
  imageScale?: number;
  /** Nom exact de la catégorie en base (résolue par identifiant ou par nom). */
  shopCategory?: string;
  /** Lien dédié (ex. page de composition d'un coffret personnalisé). */
  href?: string;
}

/** Collection (catégorie) mise en avant sur la page d'accueil. */
export interface Collection {
  /** Identifiant d'URL : /categorie/{slug}. */
  slug: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  imageScale?: number;
  imagePosition?: string;
  /** Clés acceptées pour retrouver la catégorie correspondante côté boutique. */
  categoryKeys: string[];
  subcategories: CollectionSubcategory[];
}

/**
 * Les trois collections de la maison et leurs sous-catégories.
 *
 * Ce fichier est la source unique : la page d'accueil y puise les arches,
 * et la page de collection y puise le détail et les sous-catégories.
 */
export const collections: Collection[] = [
  {
    slug: "senteurs",
    title: "Senteurs",
    tagline: "Parfums & encens",
    description:
      "Des parfums, brumes et encens pour donner à chaque pièce sa signature olfactive.",
    image: IMAGES.collections.senteurs,
    // Le pot est entouré de beaucoup d'espace dans le cliché d'origine :
    // on zoome dessus pour qu'il occupe davantage l'arche, tout en gardant
    // le couvercle et la base visibles dans le cadre.
    imageScale: 1.55,
    imagePosition: "50% 45%",
    categoryKeys: ["senteurs"],
    subcategories: [
      {
        title: "Brumes Parfumées",
        description: "Des voiles légers qui parfument l'air, le linge et les tissus.",
        icon: "air",
        image: IMAGES.collections.senteursSubcategories.brumes,
        shopCategory: "Brumes Parfumées",
      },
      {
        title: "Huiles Parfumées",
        description: "Des concentrés précieux, à diffuser ou à déposer sur la peau.",
        icon: "water_drop",
        image: IMAGES.collections.senteursSubcategories.huiles,
        shopCategory: "Huiles Parfumées",
      },
      {
        title: "Encens Signature",
        description: "Résines et bâtonnets choisis pour un rituel lent et enveloppant.",
        icon: "local_fire_department",
        image: IMAGES.collections.senteursSubcategories.encens,
        shopCategory: "Encens Signature",
      },
      {
        title: "Parfums d'ambiance",
        description: "Des compositions qui habitent chaque pièce d'un sillage reconnaissable.",
        icon: "home",
        image: IMAGES.collections.senteursSubcategories.interieur,
        shopCategory: "Parfums D’ambiance",
      },
    ],
  },
  {
    slug: "accessoires",
    title: "Accessoires",
    tagline: "Encensoirs & objets",
    description:
      "Encensoirs et objets de rituel, choisis pour leur matière, leur geste et leur présence.",
    image: IMAGES.collections.accessoires,
    categoryKeys: ["accessoires"],
    subcategories: [
      {
        title: "Brûleurs & Diffuseurs",
        description: "Laiton, céramique ou pierre : des pièces qui accompagnent la fumée.",
        icon: "local_fire_department",
        image: IMAGES.collections.accessoiresSubcategories.bruleurs,
        shopCategory: "Brûleurs & Diffuseurs",
      },
      {
        title: "Encensoirs Traditionnels",
        description: "Des objets façonnés à la main, dans la tradition des arts de la maison.",
        icon: "diamond",
        image: IMAGES.collections.accessoiresSubcategories.encensoirs,
        // L'objet est petit dans le cliché d'origine : on resserre le cadrage
        // pour qu'il occupe l'arche comme les autres visuels.
        imageScale: 1.15,
        shopCategory: "Encensoirs Traditionnels",
      },
    ],
  },
  {
    slug: "coffrets",
    title: "Coffrets",
    tagline: "À offrir",
    description:
      "Des écrins prêts à offrir, pour découvrir la maison ou composer une attention sur mesure.",
    image: IMAGES.collections.coffrets,
    categoryKeys: ["coffrets"],
    subcategories: [
      {
        title: "Coffrets Découverte",
        description: "Une première rencontre avec l'univers MOLAABI, à offrir ou à s'offrir.",
        icon: "redeem",
        image: IMAGES.collections.coffretsSubcategories.decouverte,
        shopCategory: "Coffrets Découverte",
      },
      {
        title: "Coffrets Personnalisés",
        description: "Composez librement votre coffret à partir des produits de la boutique.",
        icon: "auto_awesome",
        image: IMAGES.collections.coffretsSubcategories.personnalises,
        href: ROUTES.customCoffret,
      },
    ],
  },
];

/** Retrouve une collection par son identifiant d'URL. */
export function collectionBySlug(slug: string): Collection | undefined {
  return collections.find((collection) => collection.slug === slug);
}
