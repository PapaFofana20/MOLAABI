/** Bibliothèque centrale des visuels (servis depuis /public/images). */
export const IMAGES = {
  hero: "/images/hero.jpg",
  heroSlides: [
    "/images/hero-1.jpg",
    "/images/hero-2.jpg",
    "/images/hero-3.jpg",
    "/images/hero-4.jpg",
    "/images/hero-5.jpg",
    "/images/hero-6.jpg",
  ],
  incense: "/images/incense.jpg",
  aboutHero: "/images/about-hero.jpg",
  aboutMaison: "/images/about/maison.jpg",
  aboutParfums: "/images/about/parfums.jpg",
  aboutEncens: "/images/about/encens.jpg",
  aboutLala: "/images/lala-gaye.jpg",
  aboutQuote: "/images/about-quote.jpg",
  collections: {
    senteurs: "/images/collections/senteurs.jpg",
    accessoires: "/images/collections/accessoires.jpg",
    coffrets: "/images/collections/coffrets.webp",
    /** Visuels des quatre sous-catégories de la collection « Senteurs ». */
    senteursSubcategories: {
      brumes: "/images/collections/senteurs/brumes-parfumees.jpg",
      huiles: "/images/collections/senteurs/huiles-parfumees.jpg",
      encens: "/images/collections/senteurs/encens-signature.jpg",
      interieur: "/images/collections/senteurs/parfums-ambiance.jpg",
    },
    /** Visuels des sous-catégories de la collection « Accessoires ». */
    accessoiresSubcategories: {
      bruleurs: "/images/collections/accessoires/bruleurs-diffuseurs.jpg",
      encensoirs: "/images/collections/accessoires/encensoirs-traditionnels.jpg",
    },
    /** Visuels des sous-catégories de la collection « Coffrets ». */
    coffretsSubcategories: {
      decouverte: "/images/collections/coffrets/coffrets-decouverte.jpg",
      personnalises: "/images/collections/coffrets/coffrets-personnalises.jpg",
      personnalises2: "/images/collections/coffrets/coffrets-personnalises-2.jpg",
    },
  },
  /** Carrousel de la section « coffret personnalisé » de l'accueil. */
  customCoffretSlides: [
    "/images/collections/coffrets/coffrets-personnalises.jpg",
    "/images/collections/coffrets/coffrets-decouverte.jpg",
    "/images/collections/coffrets/coffrets-personnalises-2.jpg",
  ],
  editorial: "/images/editorial.jpg",
  editorialHome: "/images/editorial-home.jpg",
  /** Visuels du carrousel éditorial « L'art de parfumer vos instants ». */
  carousel: {
    soCharm: "/images/carousel/so-charm.jpg",
    goldenSpice: "/images/carousel/golden-spice.jpg",
    snowFlakes: "/images/carousel/snow-flakes.jpg",
    lotusFleur: "/images/carousel/lotus-fleur.jpg",
  },
  partners: {
    haske: "/images/partners/haske.webp",
    sablux: "/images/partners/sablux.webp",
    mitreli: "/images/partners/mitreli-energy.webp",
    bankOfAfrica: "/images/partners/bank-of-africa.webp",
  },
  about: "/images/about.jpg",
  perfumeA: "/images/perfume-a.jpg",
  perfumeB: "/images/perfume-b.jpg",
  perfumeC: "/images/perfume-c.jpg",
  coffret: "/images/coffret.jpg",
  diffuser: "/images/diffuser.jpg",
  resin: "/images/resin.jpg",
  promo1: "/images/promo1.jpg",
  promo2: "/images/promo2.jpg",
  promo3: "/images/promo3.webp",
} as const;

export interface LibraryImage {
  url: string;
  label: string;
}

/** Visuels proposés dans l'éditeur de produits (démo). */
export const IMAGE_LIBRARY: LibraryImage[] = [
  { url: IMAGES.perfumeA, label: "Flacon cristal & roses" },
  { url: IMAGES.perfumeB, label: "Flacon brun & or" },
  { url: IMAGES.perfumeC, label: "Flacon miel & pampa" },
  { url: IMAGES.hero, label: "Flacon sur pierre" },
  { url: IMAGES.incense, label: "Encensoir laiton" },
  { url: IMAGES.resin, label: "Résines & bâtonnets" },
  { url: IMAGES.coffret, label: "Coffret satin" },
  { url: IMAGES.diffuser, label: "Diffuseur & bougie" },
  { url: IMAGES.about, label: "Atelier du parfumeur" },
  { url: IMAGES.editorial, label: "Ambiance ambrée" },
];
