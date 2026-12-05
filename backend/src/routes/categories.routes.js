import { Router } from "express";
import { readDb, writeDb } from "../data/store.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, categorySchema } from "../middleware/validateMiddleware.js";
import { supabase } from "../data/store.js";

const router = Router();

/**
 * Liste publique des catégories (boutique, menu burger, etc.)
 * Lecture directe depuis Supabase.
 */
router.get("/", async (_req, res) => {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    return res.status(500).json({ error: "Impossible de charger les catégories." });
  }

  res.json(data || []);
});

/**
 * Créer une catégorie (réservé aux admins authentifiés)
 */
router.post("/", authenticateToken, validate(categorySchema), async (req, res) => {
  const { name, slug, tagline, description, image } = req.body;

  const { data, error } = await supabase
    .from("categories")
    .insert({ name, slug, tagline, description, image })
    .select()
    .single();

  if (error) {
    return res.status(409).json({ error: "Cette catégorie existe déjà." });
  }

  res.status(201).json(data);
});

/**
 * Supprimer une catégorie (réservé aux admins authentifiés)
 */
router.delete("/:id", authenticateToken, async (req, res) => {
  const { error } = await supabase.from("categories").delete().eq("id", req.params.id);

  if (error) {
    return res.status(500).json({ error: "Impossible de supprimer la catégorie." });
  }

  res.status(204).end();
});

export default router;
