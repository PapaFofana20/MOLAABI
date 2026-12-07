import { Router } from "express";
import { dbFail } from "../data/dbError.js";
import { supabase } from "../data/store.js";
import { mapSettings, toSettingsRow } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticateToken, requireAdminRole } from "../middleware/authMiddleware.js";
import { validate, settingsSchema } from "../middleware/validateMiddleware.js";

const router = Router();

/** Lecture publique des paramètres (informations boutique, sans secret). */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
    if (error) return dbFail(res, error, "Impossible de charger les paramètres.");
    // Valeurs par défaut si la ligne singleton n'existe pas encore.
    res.json(mapSettings(data || {}));
  }),
);

/** Mise à jour réservée aux administrateurs. */
router.put(
  "/",
  authenticateToken,
  requireAdminRole,
  validate(settingsSchema),
  asyncHandler(async (req, res) => {
    const row = { ...toSettingsRow(req.body, true), updated_at: new Date().toISOString() };
    const { data, error } = await supabase
      .from("settings")
      .update(row)
      .eq("id", 1)
      .select()
      .maybeSingle();
    if (error) return dbFail(res, error, "Impossible de mettre à jour les paramètres.");
    // La ligne singleton est créée par la migration ; si elle a été supprimée,
    // on le signale explicitement plutôt que de renvoyer un 404 trompeur.
    if (!data) return res.status(404).json({ error: "Paramètres introuvables" });
    res.json(mapSettings(data));
  }),
);

export default router;
