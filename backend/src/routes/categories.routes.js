import { Router } from "express";
import { dbFail } from "../data/dbError.js";
import { supabase } from "../data/store.js";
import { mapCategory, toCategoryRow } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticateToken, requireAdminRole } from "../middleware/authMiddleware.js";
import { validate, categorySchema } from "../middleware/validateMiddleware.js";
import { isUuid } from "../middleware/validateParams.js";

const router = Router();

/** Liste publique des catégories. */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase.from("categories").select("*").order("name", { ascending: true });
    if (error) return res.status(500).json({ error: "Impossible de charger les catégories." });
    res.json((data || []).map(mapCategory));
  }),
);

router.post(
  "/",
  authenticateToken,
  requireAdminRole,
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    const { data, error } = await supabase
      .from("categories")
      .insert(toCategoryRow(req.body))
      .select()
      .single();
    if (error) return dbFail(res, error, "Impossible de créer la catégorie.", {
      conflictMessage: "Cette catégorie existe déjà.",
    });
    res.status(201).json(mapCategory(data));
  }),
);

router.delete(
  "/:id",
  authenticateToken,
  requireAdminRole,
  asyncHandler(async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ error: "Identifiant invalide" });
    const { data: products, error: readError } = await supabase
      .from("products")
      .select("id")
      .eq("category_id", req.params.id)
      .limit(1);
    if (readError) {
      console.error("[Categories] Usage check failed:", readError.code, readError.message);
      return res.status(500).json({ error: "Impossible de supprimer la catégorie." });
    }
    if (products?.length) return res.status(409).json({ error: "Catégorie encore utilisée par des produits." });
    const { data: deleted, error } = await supabase
      .from("categories")
      .delete()
      .eq("id", req.params.id)
      .select("id");
    if (error) {
      console.error("[Categories] Delete failed:", error.code, error.message);
      return res.status(500).json({ error: "Impossible de supprimer la catégorie." });
    }
    if (!deleted?.length) return res.status(404).json({ error: "Catégorie introuvable" });
    res.status(204).end();
  }),
);

export default router;
