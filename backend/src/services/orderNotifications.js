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
 *
 * Fiabilité : chaque commande crée une entrée dans `order_notifications`
 * (table persistée, donc survit aux redémarrages de Render). Un envoi
 * immédiat est tenté ; s'il échoue, un worker périodique reprend les
 * notifications dues avec un backoff exponentiel, jusqu'à épuisement.
 */
import { env } from "../config/env.js";
import { hasTable } from "../data/schemaCaps.js";
import { supabase } from "../data/store.js";

/** Délai maximal accordé à l'appel externe : ne bloque pas la réponse client. */
const REQUEST_TIMEOUT_MS = 8000;

/** Backoff exponentiel : 1 min, 2, 4, 8, 16, 32 (plafonné). */
const BASE_DELAY_MS = 60_000;
const MAX_DELAY_MS = 30 * 60_000;
const MAX_ATTEMPTS = 6;

/** Nombre de notifications traitées par passage du worker. */
const BATCH_SIZE = 10;

const CHANNEL = "whatsapp";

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
 * Envoi bas niveau du message à CallMeBot.
 *
 * Ne lève jamais : renvoie { sent, reason } pour que l'appelant puisse
 * journaliser sans interrompre la création de commande.
 */
async function sendWhatsApp(order) {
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

/**
 * Enregistre la notification d'une commande dans la file, puis tente un
 * envoi immédiat. Si l'envoi échoue, la ligne reste `pending` avec un
 * `next_attempt_at` décalé : le worker la reprendra.
 *
 * Ne lève jamais. Sans la table (migration non appliquée), se rabat sur un
 * envoi direct sans file, pour ne rien casser.
 */
export async function notifyNewOrder(order) {
  // Sans les variables CallMeBot, on ne met RIEN en file : les lignes
  // `pending` accumulées alors seraient toutes envoyées en rafale au gérant
  // le jour où la configuration est ajoutée.
  if (!env.whatsappAlertPhone || !env.whatsappAlertApikey) {
    return { sent: false, reason: "non-configuré" };
  }

  // Envoi direct si la file n'est pas disponible : dégradation propre.
  if (!(await hasTable("order_notifications"))) {
    return sendWhatsApp(order);
  }

  const now = Date.now();
  const { data: inserted, error: insertError } = await supabase
    .from("order_notifications")
    .insert({
      order_id: order.id,
      channel: CHANNEL,
      status: "pending",
      attempts: 0,
      max_attempts: MAX_ATTEMPTS,
      // Bail de 2 minutes : pendant l'envoi immédiat (jusqu'à 8 s), le worker
      // périodique ne doit pas lire cette ligne et envoyer un second message.
      // En cas d'échec immédiat, attemptNotification replanifie de toute façon
      // à +1 min ; en cas de crash, le worker reprend après le bail.
      next_attempt_at: new Date(now + 2 * 60_000).toISOString(),
    })
    .select("id, attempts, max_attempts")
    .maybeSingle();

  if (insertError) {
    // 23505 : notification déjà enregistrée pour cette commande (rejeu) —
    // on ne renvoie pas un second message au gérant.
    if (insertError.code === "23505") {
      return { sent: false, reason: "déjà planifiée" };
    }
    console.error("[WhatsApp] Enregistrement en file impossible :", insertError.message);
    return sendWhatsApp(order);
  }
  if (!inserted) return sendWhatsApp(order);

  return attemptNotification(inserted.id, order);
}

/**
 * Tente l'envoi d'une notification de la file et met à jour son état.
 * Succès -> `sent` ; échec -> `pending` replanifié, ou `failed` si épuisé.
 */
async function attemptNotification(id, order) {
  const result = await sendWhatsApp(order);

  if (result.sent) {
    const { error: sentError } = await supabase
      .from("order_notifications")
      .update({ status: "sent", sent_at: new Date().toISOString(), updated_at: new Date().toISOString(), last_error: null })
      .eq("id", id);
    // Sans ce contrôle, une écriture perdue laissait la ligne `pending` :
    // le worker renverrait le message une seconde fois.
    if (sentError) console.error("[WhatsApp] Enregistrement du succès impossible :", sentError.message);
    return result;
  }

  // Replanification avec backoff, ou abandon après le nombre d'essais maximal.
  const { data: row } = await supabase
    .from("order_notifications")
    .select("attempts, max_attempts")
    .eq("id", id)
    .maybeSingle();

  const attempts = (Number(row?.attempts) || 0) + 1;
  const maxAttempts = Number(row?.max_attempts) || MAX_ATTEMPTS;

  if (attempts >= maxAttempts) {
    const { error: failedError } = await supabase
      .from("order_notifications")
      .update({ status: "failed", attempts, last_error: result.reason, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (failedError) console.error("[WhatsApp] Enregistrement de l'abandon impossible :", failedError.message);
    console.error(`[WhatsApp] Notification ${id} abandonnée après ${attempts} tentatives : ${result.reason}`);
    return result;
  }

  const delay = Math.min(BASE_DELAY_MS * 2 ** (attempts - 1), MAX_DELAY_MS);
  const { error: retryError } = await supabase
    .from("order_notifications")
    .update({
      status: "pending",
      attempts,
      last_error: result.reason,
      next_attempt_at: new Date(Date.now() + delay).toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (retryError) console.error("[WhatsApp] Replanification impossible :", retryError.message);

  console.log(
    `[WhatsApp] Notification ${id} replanifiée dans ${Math.round(delay / 1000)} s (tentative ${attempts}/${maxAttempts}).`,
  );
  return result;
}

/**
 * Traite les notifications dues : reprise des envois ayant échoué.
 * Appelée périodiquement par le serveur. Ne lève jamais.
 */
export async function processPendingNotifications() {
  if (!(await hasTable("order_notifications"))) return { processed: 0, sent: 0 };
  if (!env.whatsappAlertPhone || !env.whatsappAlertApikey) return { processed: 0, sent: 0 };

  const { data: due, error } = await supabase
    .from("order_notifications")
    .select("id, order_id, attempts, max_attempts")
    .eq("channel", CHANNEL)
    .eq("status", "pending")
    .lte("next_attempt_at", new Date().toISOString())
    .order("next_attempt_at", { ascending: true })
    .limit(BATCH_SIZE);

  if (error) {
    console.error("[WhatsApp] Lecture de la file impossible :", error.message);
    return { processed: 0, sent: 0 };
  }
  if (!due?.length) return { processed: 0, sent: 0 };

  // Récupérer les commandes concernées en une requête.
  const ids = [...new Set(due.map((r) => r.order_id))];
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .in("id", ids);

  if (ordersError) {
    // Ne jamais confondre « lecture impossible » avec « commande supprimée » :
    // les lignes restent pending et seront reprises au prochain passage.
    console.error("[WhatsApp] Lecture des commandes impossible :", ordersError.message);
    return { processed: 0, sent: 0 };
  }

  const { mapOrder } = await import("../mappers/index.js");
  const byId = new Map((orders || []).map((o) => [o.id, mapOrder(o, o.order_items || [])]));

  let sent = 0;
  for (const row of due) {
    const order = byId.get(row.order_id);
    if (!order) {
      // Commande introuvable (supprimée, ou lecture partielle). Sans cette
      // clôture, la ligne resterait `pending` et serait retentée à chaque
      // passage du worker, indéfiniment : on l'abandonne explicitement.
      await supabase
        .from("order_notifications")
        .update({
          status: "failed",
          last_error: "commande introuvable",
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      console.error(`[WhatsApp] Notification ${row.id} abandonnée : commande introuvable.`);
      continue;
    }
    const result = await attemptNotification(row.id, order);
    if (result.sent) sent += 1;
  }
  return { processed: due.length, sent };
}
