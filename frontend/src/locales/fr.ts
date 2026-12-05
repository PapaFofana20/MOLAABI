import { IMAGES } from "@/assets/images";
import { ROUTES } from "@/utils/constants";

export const navLinks = [
  { label: "Accueil", to: ROUTES.home },
  { label: "Boutique", to: ROUTES.shop },
  { label: "À propos", to: ROUTES.about },
  { label: "Contact", to: ROUTES.contact },
];

export const announcements = [
  { icon: "local_shipping", text: "Livraison offerte dès 150 000 FCFA d'achat" },
  { icon: "auto_awesome", text: "Nouveauté : Santal Éclat n°3, notre signature, est arrivé" },
  { icon: "redeem", text: "Offres spéciales sur une sélection de parfums et coffrets" },
];

export const benefits = [
  { icon: "local_shipping", title: "Livraison soignée", text: "Dakar sous 24–48 h, régions sous 5 jours" },
  { icon: "diamond", title: "Sélection premium", text: "Des créations choisies avec exigence" },
  { icon: "verified", title: "Qualité garantie", text: "Matières nobles, authenticité certifiée" },
  { icon: "lock", title: "Paiement sécurisé", text: "Paiement à la livraison" },
];

export const testimonials = [
  {
    quote: "Rose Ambrée est tout simplement sublime. Un sillage élégant qui tient toute la journée, et un écrin magnifique.",
    author: "Aminata D.",
    place: "Dakar",
  },
  {
    quote: "L'Oud Impérial est d'une profondeur rare. Livraison rapide et emballage digne d'une grande maison.",
    author: "Ibrahima F.",
    place: "Almadies",
  },
  {
    quote: "J'ai offert le coffret découverte : un vrai moment de grâce. Le service client est aux petits soins.",
    author: "Khady T.",
    place: "Ngor",
  },
];

export const promoCards = [
  {
    eyebrow: "Tout juste arrivé",
    title: "Nouveautés",
    to: `${ROUTES.shop}?collection=new`,
    image: IMAGES.perfumeA,
    cta: "Voir les nouveautés",
  },
  {
    eyebrow: "Plébiscités",
    title: "Meilleures ventes",
    to: `${ROUTES.shop}?collection=bestsellers`,
    image: IMAGES.perfumeB,
    cta: "Découvrir",
  },
  {
    eyebrow: "Édition limitée",
    title: "Offres spéciales",
    to: `${ROUTES.shop}?collection=promo`,
    image: IMAGES.coffret,
    cta: "Profiter des offres",
  },
];

export const about = {
  pillars: [
    {
      number: "01",
      title: "Intention",
      text: "Chaque création naît d'une émotion, d'un souvenir, d'un lieu. Nous composons peu, mais avec justesse.",
    },
    {
      number: "02",
      title: "Matières nobles",
      text: "Oud, oliban, santal, rose : nous sélectionnons des matières naturelles, issues de filières respectueuses.",
    },
    {
      number: "03",
      title: "Savoir-faire",
      text: "Des parfumeurs et des artisans, des encensoirs ciselés à la main aux flacons finis un à un.",
    },
  ],
  steps: [
    { icon: "travel_explore", title: "Sourcing", text: "Une quête des meilleures matières, de la résine d'oliban aux bois précieux." },
    { icon: "science", title: "Composition", text: "Des accords patiemment affinés avec nos parfumeurs partenaires." },
    { icon: "verified", title: "Contrôle", text: "Chaque lot est éprouvé : tenue, sillage, pureté et authenticité." },
    { icon: "redeem", title: "Écrin", text: "Un emballage soigné, pensé pour être offert ou savouré en privé." },
  ],
};

export const contactReasons = ["Question sur un produit", "Suivi de commande", "Conseil olfactif", "Commande professionnelle / cadeaux", "Autre demande"];

export const infoModals = {
  delivery: {
    title: "Livraison & retours",
    paragraphs: [
      "Livraison à Dakar et sa banlieue sous 24 à 48 h ouvrées. Expédition vers les autres régions du Sénégal sous 3 à 5 jours ouvrés.",
      "Les frais de livraison sont calculés au panier et offerts dès 150 000 FCFA d'achat.",
      "Un produit non ouvert peut être retourné sous 7 jours après réception. Contactez notre service client pour organiser le retour.",
    ],
  },
  payment: {
    title: "Moyens de paiement",
    paragraphs: [
      "Nous acceptons le paiement à la livraison (espèces) à la réception de votre commande.",
      "Dans cette version de démonstration, aucun paiement réel n'est déclenché : la commande est simplement enregistrée.",
    ],
  },
  legal: {
    title: "Mentions légales",
    paragraphs: [
      "Site édité par MOLAABI — Parfums & Encens, 12 avenue Léopold Sédar Senghor, Dakar, Sénégal.",
      "Hébergement et conception : plateforme de démonstration front-end. Les produits, prix et commandes présentés sont fictifs.",
    ],
  },
  terms: {
    title: "Conditions générales de vente",
    paragraphs: [
      "Les prix sont indiqués en francs CFA (FCFA), toutes taxes comprises. Toute commande vaut acceptation des présentes conditions.",
      "La commande est confirmée après validation par notre équipe. Les délais de livraison sont donnés à titre indicatif.",
    ],
  },
  privacy: {
    title: "Politique de confidentialité",
    paragraphs: [
      "Nous collectons uniquement les informations nécessaires au traitement de votre commande : nom, téléphone, e-mail facultatif et adresse de livraison.",
      "Aucun compte client n'est créé. Vos données ne sont jamais revendues et peuvent être supprimées sur simple demande.",
    ],
  },
} as const;

export type InfoModalKey = keyof typeof infoModals;
