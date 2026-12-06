import app from "./app.js";
import { env } from "./config/env.js";

process.on("unhandledRejection", (reason) => {
  console.error("[Unhandled rejection]", reason);
});
process.on("uncaughtException", (error) => {
  console.error("[Uncaught exception]", error);
});

const server = app.listen(env.port, () => {
  console.log(`[MOLAABI Backend] Serveur démarré sur http://localhost:${env.port}`);
});

function shutdown(signal) {
  console.log(`[MOLAABI Backend] Arrêt (${signal})`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
