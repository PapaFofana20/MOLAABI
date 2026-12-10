import type { ShopSettings } from "@/types/dashboard";
import { BRAND_LOGO_URL } from "@/utils/constants";

export const defaultSettings: ShopSettings = {
  shopName: "MOLAABI",
  tagline: "Parfums & Encens",
  logoUrl: BRAND_LOGO_URL,
  email: "contact@molaabi.com",
  phone: "(+221) 77 592 38 76",
  whatsapp: "+221775923876",
  address: "Showroom - Liberté 6 Extension",
  city: "Dakar, Sénégal",
  openingHours: "Mardi – Jeudi 11h - 18h · Vendredi 15h - 18h · Samedi 11h - 18h (Dimanche & Lundi fermé)",
  instagram: "https://www.instagram.com/molaabi.co/",
  facebook: "https://www.facebook.com/Molaabi.co/",
  tiktok: "https://www.tiktok.com/@molaabi.co?lang=fr",
  deliveryFee: 2500,
  freeDeliveryThreshold: 50000,
  deliveryInfo:
    "Livraison à Dakar sous 24 à 48 h. Expédition vers les autres régions sous 3 à 5 jours ouvrés. Livraison offerte dès 50 000 FCFA d'achat.",
  paymentMethods: {
    wave: false,
    orange_money: false,
    cash_on_delivery: true,
  },
};
