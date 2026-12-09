import app from "./app.js";
import { env } from "./config/env.js";
import { cleanupExpired } from "./security/tokenBlacklist.js";
import { processPendingNotifications } from "./services/orderNotifications.js";

let server;

/** Purge périodique des jetons révoqués expirés (sinon la table croît sans fin). */
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 h

function scheduleTokenCleanup() {
  const run = () => {
    cleanupExpired().catch((error) => {
      console.error("[TokenBlacklist] Scheduled cleanup failed:", error?.message ?? error);
    });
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

function scheduleNotificationRetries() {
  const run = () => {
    processPendingNotifications().catch((error) => {
      console.error("[WhatsApp] Worker failed:", error?.message ?? error);
    });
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
