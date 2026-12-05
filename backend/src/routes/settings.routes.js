import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, settingsSchema } from "../middleware/validateMiddleware.js";
import { supabase } from "../data/store.js";

const router = Router();

/** Lecture des paramètres (singleton id = 1). */
router.get("/", authenticateToken, async (_req, res) => {
  const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();

  if (error || !data) return res.status(404).json({ error: "Paramètres introuvables" });
  res.json(data);
});

/** Mise à jour des paramètres. */
router.put("/", authenticateToken, validate(settingsSchema), async (req, res) => {
  const { data, error } = await supabase
    .from("settings")
    .update({ ...req.body, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .select()
    .single();

  if (error || !data) return res.status(404).json({ error: "Paramètres introuvables" });
  res.json(data);
});

export default router;
