import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types/order";
import type { ProductStatus } from "@/types/product";

export const BRAND_NAME = "MOLAABI";
/** Logo officiel MOLAABI, servi depuis `public/images` et utilisé partout. */
export const BRAND_LOGO_URL = "/images/logo.png";
/**
 * Quantité envoyée lorsqu'un produit est marqué « en stock ».
 *
 * La boutique raisonne en disponibilité (en stock / rupture), pas en unités :
 * cette valeur technique évite de bloquer la vente après quelques achats et
 * n'est jamais affichée. Seul le statut est montré à l'utilisateur.
 */
export const IN_STOCK_QUANTITY = 999;
export const LOW_STOCK_THRESHOLD = 5;
export const PAGE_SIZE = 9;
/**
 * Produits affichés d'abord sur mobile : la grille y est en 2 colonnes,
 * donc 10 articles = 5 rangées pleines (9 laisserait une rangée incomplète).
 */
export const MOBILE_PAGE_SIZE = 10;
/** Plafond de quantité par article, aligné sur `orderSchema` côté backend. */
export const MAX_ORDER_QUANTITY = 99;
/**
 * Numéro WhatsApp qui reçoit les commandes, au format international sans
 * espaces ni « + » (exigé par les liens wa.me).
 *
 * C'est un simple lien `wa.me` : le client ouvre WhatsApp avec le message de
 * sa commande déjà rédigé et l'envoie lui-même. Aucune passerelle, aucune API,
 * aucun service tiers.
 */
export const ORDER_WHATSAPP_NUMBER = "221785689988";

export const ROUTES = {
  home: "/",
  shop: "/boutique",
  about: "/a-propos",
  contact: "/contact",
  cart: "/panier",
  checkout: "/commande",
  privacy: "/politique-de-confidentialite",
  terms: "/conditions-generales-de-vente",
  product: (slug: string) => `/produit/${slug}`,
  collection: (slug: string) => `/categorie/${slug}`,
  customCoffret: "/coffrets-personnalises",
  confirmation: (number: string) => `/commande/confirmation/${number}`,
  receipt: (number: string) => `/commande/${number}/recu`,
  admin: {
    login: "/admin/login",
    dashboard: "/admin",
    products: "/admin/produits",
    categories: "/admin/categories",
    newProduct: "/admin/produits/nouveau",
    editProduct: (id: string) => `/admin/produits/${id}`,
    orders: "/admin/commandes",
    order: (id: string) => `/admin/commandes/${id}`,
    customers: "/admin/clients",
    inventory: "/admin/stocks",
    analytics: "/admin/statistiques",
    settings: "/admin/parametres",
    administrateurs: "/admin/administrateurs",
  },
} as const;

export const STORAGE_KEYS = {
  products: "molaabi:products:v2",
  categories: "molaabi:categories:v2",
  orders: "molaabi:orders:v2",
  cart: "molaabi:cart:v2",
  settings: "molaabi:settings:v2",
  session: "molaabi:admin-session:v2",
} as const;

export const REGIONS = [
  "Dakar",
  "Thiès",
  "Diourbel",
  "Saint-Louis",
  "Louga",
  "Fatick",
  "Kaolack",
  "Kaffrine",
  "Ziguinchor",
  "Sédhiou",
  "Kolda",
  "Tambacounda",
  "Kédougou",
  "Matam",
] as const;

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  draft: "Brouillon",
  published: "Publié",
  archived: "Archivé",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Nouvelle",
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  shipping: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export const ORDER_STATUS_ICONS: Record<OrderStatus, string> = {
  new: "fiber_new",
  pending: "schedule",
  confirmed: "task_alt",
  preparing: "inventory_2",
  shipping: "local_shipping",
  delivered: "check_circle",
  cancelled: "block",
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "new",
  "pending",
  "confirmed",
  "preparing",
  "shipping",
  "delivered",
];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Payé",
  pending: "En attente",
  failed: "Échoué",
  refunded: "Remboursé",
};

export const PAYMENT_STATUS_ICONS: Record<PaymentStatus, string> = {
  paid: "check_circle",
  pending: "hourglass_top",
  failed: "cancel",
  refunded: "undo",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  wave: "Wave",
  orange_money: "Orange Money",
  cash_on_delivery: "Paiement à la livraison",
};

export const PAYMENT_METHOD_ICONS: Record<PaymentMethod, string> = {
  wave: "waves",
  orange_money: "smartphone",
  cash_on_delivery: "payments",
};
