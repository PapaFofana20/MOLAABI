import app from "./app.js";
import { env } from "./config/env.js";
import { supabase } from "./data/store.js";
import { cleanupExpired } from "./security/tokenBlacklist.js";
import { processPendingNotifications } from "./services/orderNotifications.js";

let server;

/** Purge périodique des jetons révoqués et des clés d'idempotence expirées. */
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 h

function scheduleTokenCleanup() {
  const run = async () => {
    try {
      await cleanupExpired();
    } catch (error) {
      console.error("[TokenBlacklist] Scheduled cleanup failed:", error?.message ?? error);
    }
    // Sans cet appel, la table idempotency_keys croissait indéfiniment :
    // la fonction SQL existait déjà mais n'était jamais invoquée.
    try {
      const { error } = await supabase.rpc("cleanup_expired_idempotency_keys");
      if (error) console.error("[Idempotency] Scheduled cleanup failed:", error.message);
    } catch (error) {
      console.error("[Idempotency] Scheduled cleanup failed:", error?.message ?? error);
    }
    // Même oubli pour la file de notifications : purge des lignes traitées.
    try {
      const { error } = await supabase.rpc("cleanup_order_notifications");
      if (error) console.error("[WhatsApp] Scheduled cleanup failed:", error.message);
    } catch (error) {
      console.error("[WhatsApp] Scheduled cleanup failed:", error?.message ?? error);
    }
  };
  // Premier passage différé : ne pas ralentir le démarrage.
  const timer = setInterval(run, CLEANUP_INTERVAL_MS);
  timer.unref();
  return timer;
}

/**
 * Reprise des notifications WhatsApp en échec.
 * Toutes les 30 s : assez réactif après une panne du fournisseur, et sans
 * coût notable (une requête indexée sur les lignes dues).
 */
const NOTIFICATIONS_INTERVAL_MS = 30 * 1000;

/**
 * Un passage peut durer jusqu'à 10 × 8 s (timeout d'envoi) : sans ce verrou,
 * deux passages se chevauchaient, lisaient les mêmes lignes `pending` et
 * envoyaient deux fois le message au gérant.
 */
let notificationsRunning = false;

function scheduleNotificationRetries() {
  const run = async () => {
    if (notificationsRunning) return;
    notificationsRunning = true;
    try {
      await processPendingNotifications();
    } catch (error) {
      console.error("[WhatsApp] Worker failed:", error?.message ?? error);
    } finally {
      notificationsRunning = false;
    }
  };
  const timer = setInterval(run, NOTIFICATIONS_INTERVAL_MS);
  timer.unref();
  return timer;
}

process.on("unhandledRejection", (reason) => {
  console.error("[Unhandled rejection]", reason);
});

//node recommande de ne pas poursuivre après une exception non capturée :
//le processus peut être dans un état incohérent (F-05).
process.on("uncaughtException", (error) => {
  console.error("[Uncaught exception]", error);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
  setTimeout(() => process.exit(1), 5_000).unref();
});

if (env.nodeEnv === "production" && !env.trustProxy) {
  // Derrière le proxy de l'hébergeur, toutes les requêtes portent alors l'IP du
  // proxy : les limites de débit deviennent globales (30 commandes/h pour tout
  // le site). On avertit très fort sans bloquer le démarrage.
  console.warn(
    "[MOLAABI Backend] ATTENTION : TRUST_PROXY n'est pas activé en production. " +
      "Les limites de débit s'appliqueront globalement et non par client.",
  );
}

server = app.listen(env.port, () => {
  console.log(`[MOLAABI Backend] Serveur démarré sur http://localhost:${env.port}`);
  scheduleTokenCleanup();
  scheduleNotificationRetries();
});

function shutdown(signal) {
  console.log(`[MOLAABI Backend] Arrêt (${signal})`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
