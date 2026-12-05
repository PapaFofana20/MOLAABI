import { IMAGES } from "@/assets/images";
import type { Category } from "@/types/product";

export const seedCategories: Category[] = [
  {
    id: "femme",
    name: "Parfums pour femme",
    tagline: "Floraux & ambrés",
    description: "Des sillages solaires et enveloppants, entre fleurs blanches, ambre et vanille.",
    image: IMAGES.perfumeA,
  },
  {
    id: "homme",
    name: "Parfums pour homme",
    tagline: "Boisés & profonds",
    description: "Oud, cuir et vétiver : des compositions affirmées, élégantes et durables.",
    image: IMAGES.perfumeB,
  },
  {
    id: "mixte",
    name: "Parfums mixtes",
    tagline: "Sans frontières",
    description: "Des signatures partagées, pensées pour toutes les peaux et toutes les histoires.",
    image: IMAGES.perfumeC,
  },
  {
    id: "encens",
    name: "Encens",
    tagline: "Résines & bâtonnets",
    description: "Oliban, myrrhe, benjoin : des encens naturels pour apaiser et sublimer la maison.",
    image: IMAGES.resin,
  },
  {
    id: "encensoirs",
    name: "Encensoirs",
    tagline: "Artisanat d'exception",
    description: "Brûleurs en laiton, céramique et pierre, façonnés à la main par des artisans.",
    image: IMAGES.incense,
  },
  {
    id: "coffrets",
    name: "Coffrets parfumés",
    tagline: "À offrir",
    description: "Des coffrets pensés comme des écrins pour découvrir, offrir ou se faire plaisir.",
    image: IMAGES.coffret,
  },
  {
    id: "interieur",
    name: "Parfums d'intérieur",
    tagline: "Maison & ambiance",
    description: "Diffuseurs, bougies et brumes pour habiller chaque pièce d'un sillage signature.",
    image: IMAGES.diffuser,
  },
];
