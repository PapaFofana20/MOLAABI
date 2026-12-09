/**
 * Notification WhatsApp du gérant à chaque nouvelle commande.
 *
 * Utilise CallMeBot (https://www.callmebot.com/blog/free-api-whatsapp-messages/) :
 * le gérant envoie « I allow callmebot to send me messages » au +34 644 51 95 23
 * depuis son WhatsApp, reçoit une clé API, et la renseigne dans Render avec son
 * numéro. Le service est gratuit mais non officiel : un échec d'envoi ne doit
 * JAMAIS faire échouer la commande côté client.
 *
 * Configuration (variables d'environnement, côté Render) :
 *   WHATSAPP_ALERT_PHONE  numéro du gérant au format international, ex. +221775923876
 *   WHATSAPP_ALERT_APIKEY clé API reçue de CallMeBot
 *
 * Sans ces variables, la notification est simplement désactivée.
 */
import { env } from "../config/env.js";

/** Délai maximal accordé à l'appel externe : ne bloque pas la réponse client. */
const REQUEST_TIMEOUT_MS = 8000;

const PAYMENT_LABELS = {
  wave: "Wave",
  orange_money: "Orange Money",
  cash_on_delivery: "Paiement à la livraison",
};

/** Formate un montant en FCFA avec séparateur d'espace insécable. */
function money(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? Math.round(n) : 0;
  return `${safe.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

/**
 * Construit le message lisible par le gérant sur son téléphone.
 * Volontairement en texte brut : WhatsApp n'affiche pas de markdown riche,
 * et un message court se lit d'un coup d'œil.
 */
export function buildOrderMessage(order) {
  const lines = [];

  lines.push(`🛍️ NOUVELLE COMMANDE ${order.number}`);
  lines.push("");

  // Client
  const customer = order.customer || {};
  lines.push(`👤 ${customer.firstName || ""} ${customer.lastName || ""}`.trim());
  if (customer.phone) lines.push(`📞 ${customer.phone}`);
  if (customer.email) lines.push(`✉️ ${customer.email}`);

  // Livraison
  const delivery = order.delivery || {};
  const place = [delivery.address, delivery.city, delivery.region].filter(Boolean).join(", ");
  if (place) lines.push(`📍 ${place}`);
  if (delivery.instructions) lines.push(`📝 ${delivery.instructions}`);

  lines.push("");

  // Articles : nom du produit et quantité commandée
  lines.push("🧾 Articles :");
  for (const item of order.items || []) {
    const qty = Number(item.quantity) || 1;
    const unit = Number(item.unitPrice) || 0;
    lines.push(`• ${item.name} × ${qty} = ${money(unit * qty)}`);
  }

  lines.push("");

  // Récapitulatif de prix
  lines.push(`Sous-total : ${money(order.subtotal)}`);
  const shipping = Number(order.shippingFee) || 0;
  lines.push(`Livraison : ${shipping === 0 ? "offerte" : money(shipping)}`);
  lines.push(`💰 TOTAL : ${money(order.total)}`);
  lines.push("");

  lines.push(`Paiement : ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || "—"}`);

  return lines.join("\n");
}

/**
 * Envoie la notification WhatsApp au gérant.
 *
 * Ne lève jamais : renvoie { sent, reason } pour que l'appelant puisse
 * journaliser sans interrompre la création de commande.
 */
export async function notifyNewOrder(order) {
  if (!env.whatsappAlertPhone || !env.whatsappAlertApikey) {
    return { sent: false, reason: "non-configuré" };
  }

  const message = buildOrderMessage(order);
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("phone", env.whatsappAlertPhone);
  url.searchParams.set("text", message);
  url.searchParams.set("apikey", env.whatsappAlertApikey);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, { method: "GET", signal: controller.signal });
    const body = await response.text();

    if (!response.ok) {
      console.error("[WhatsApp] Échec de l'envoi :", response.status, body.slice(0, 200));
      return { sent: false, reason: `HTTP ${response.status}` };
    }
    // CallMeBot renvoie du texte : on détecte les erreurs applicatives.
    if (/error|invalid|not allowed|exceed/i.test(body)) {
      console.error("[WhatsApp] Refus du fournisseur :", body.slice(0, 200));
      return { sent: false, reason: body.slice(0, 120) };
    }
    console.log(`[WhatsApp] Commande ${order.number} transmise au gérant.`);
    return { sent: true };
  } catch (error) {
    const reason = error?.name === "AbortError" ? "délai dépassé" : error?.message || "erreur réseau";
    console.error("[WhatsApp] Envoi impossible :", reason);
    return { sent: false, reason };
  } finally {
    clearTimeout(timer);
  }
}
