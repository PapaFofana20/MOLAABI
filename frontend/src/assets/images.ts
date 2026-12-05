/** Bibliothèque centrale des visuels (servis depuis /public/images). */
export const IMAGES = {
  hero: "images/hero.jpg",
  heroSlides: [
    "images/hero-1.jpg",
    "images/hero-2.jpg",
    "images/hero-3.jpg",
    "images/hero-4.jpg",
    "images/hero-5.jpg",
    "images/hero-6.jpg",
  ],
  incense: "images/incense.jpg",
  editorial: "images/editorial.jpg",
  about: "images/about.jpg",
  perfumeA: "images/perfume-a.jpg",
  perfumeB: "images/perfume-b.jpg",
  perfumeC: "images/perfume-c.jpg",
  coffret: "images/coffret.jpg",
  diffuser: "images/diffuser.jpg",
  resin: "images/resin.jpg",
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
