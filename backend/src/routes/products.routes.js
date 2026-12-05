import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, productSchema } from "../middleware/validateMiddleware.js";
import { supabase } from "../data/store.js";

const router = Router();

/** Liste publique des produits publiés. */
router.get("/", authenticateToken, async (_req, res) => {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: "Impossible de charger les produits." });
  res.json(data || []);
});

/** Détail d'un produit. */
router.get("/:id", authenticateToken, async (req, res) => {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .or(`id.eq.${req.params.id},slug.eq.${req.params.id}`)
    .single();

  if (error || !data) return res.status(404).json({ error: "Produit introuvable" });
  res.json(data);
});

/** Créer un produit. */
router.post("/", authenticateToken, validate(productSchema), async (req, res) => {
  const { data, error } = await supabase
    .from("products")
    .insert({
      ...req.body,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: "Impossible de créer le produit." });
  res.status(201).json(data);
});

/** Mettre à jour un produit. */
router.put("/:id", authenticateToken, validate(productSchema.partial()), async (req, res) => {
  const { data, error } = await supabase
    .from("products")
    .update({ ...req.body, updated_at: new Date().toISOString() })
    .eq("id", req.params.id)
    .select()
    .single();

  if (error || !data) return res.status(404).json({ error: "Produit introuvable" });
  res.json(data);
});

/** Supprimer un produit. */
router.delete("/:id", authenticateToken, async (req, res) => {
  const { error } = await supabase.from("products").delete().eq("id", req.params.id);
  if (error) return res.status(404).json({ error: "Produit introuvable" });
  res.status(204).end();
});

export default router;
