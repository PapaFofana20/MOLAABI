import { Router } from "express";
import { supabase } from "../data/store.js";

const router = Router();

/**
 * Vivacité : ne teste volontairement PAS la base. Un health-check qui dépend
 * d'un service tiers ferait redémarrer le processus à chaque incident Supabase.
 */
router.get("/", (_req, res) => {
  res.json({ status: "ok", service: "molaabi-backend", timestamp: new Date().toISOString() });
});

/**
 * Disponibilité : vérifie que la base répond réellement. À utiliser comme
 * readiness probe (et non comme liveness probe). Répond 503 si la base est
 * injoignable ou si le timeout de 8 s est atteint.
 */
router.get("/ready", async (_req, res) => {
  const startedAt = Date.now();
  try {
    const { error } = await supabase.from("settings").select("id").limit(1);
    if (error) {
      console.error("[Health] Base indisponible:", error.code, error.message);
      return res.status(503).json({ status: "degraded", database: "unavailable" });
    }
    return res.json({ status: "ready", database: "ok", latencyMs: Date.now() - startedAt });
  } catch (error) {
    console.error("[Health] Base injoignable:", error?.message ?? error);
    return res.status(503).json({ status: "degraded", database: "unreachable" });
  }
});

export default router;
