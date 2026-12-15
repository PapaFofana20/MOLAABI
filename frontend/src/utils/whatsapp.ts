import type { Order } from "@/types/order";
import { BRAND_NAME, ORDER_WHATSAPP_NUMBER, PAYMENT_METHOD_LABELS } from "./constants";
import { formatCurrency } from "./formatCurrency";

/**
 * Liens WhatsApp « wa.me ».
 *
 * Aucune passerelle n'est nécessaire : le client ouvre WhatsApp avec un
 * message déjà rédigé, adressé au gérant, et n'a plus qu'à l'envoyer.
 * Toute la logique de formatage vit ici pour rester testable et cohérente
 * entre la redirection après commande et le reçu.
 */

/** wa.me n'accepte que des chiffres : ni « + », ni espaces, ni tirets. */
export function normalizeWhatsAppNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

/**
 * Construit le lien wa.me, ou `null` si le numéro ne contient aucun chiffre
 * (mieux vaut ne rien afficher qu'un lien cassé).
 */
export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const number = normalizeWhatsAppNumber(phone);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/**
 * Message pré-rempli, rédigé du point de vue du client : le gérant doit
 * pouvoir traiter la commande d'un coup d'œil, sans ouvrir l'administration.
 * Texte brut volontairement : WhatsApp n'affiche pas de markdown riche.
 */
export function buildOrderWhatsAppMessage(order: Order): string {
  const lines: string[] = [];

  lines.push(`Bonjour ${BRAND_NAME} 👋`);
  lines.push(`Je viens de passer la commande ${order.number}.`);

  lines.push("");
  lines.push("🧾 Articles :");
  for (const item of order.items) {
    lines.push(`• ${item.quantity} × ${item.name}`);
  }

  lines.push("");
  const customer = [order.customer.firstName, order.customer.lastName].filter(Boolean).join(" ");
  if (customer) lines.push(`👤 ${customer}`);
  if (order.customer.phone) lines.push(`📞 ${order.customer.phone}`);

  const delivery = order.delivery;
  const place = [delivery.address, delivery.city, delivery.region].filter(Boolean).join(", ");
  if (place) lines.push(`📍 ${place}`);
  if (delivery.instructions) lines.push(`📝 ${delivery.instructions}`);

  lines.push("");
  lines.push(`💳 ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`);
  lines.push(`💰 Total : ${formatCurrency(order.total)}`);

  lines.push("");
  lines.push("Merci de me confirmer la réception 🙏");

  return lines.join("\n");
}

/** Lien WhatsApp complet pour une commande donnée. */
export function buildOrderWhatsAppUrl(
  order: Order,
  phone: string = ORDER_WHATSAPP_NUMBER,
): string | null {
  return buildWhatsAppUrl(phone, buildOrderWhatsAppMessage(order));
}
