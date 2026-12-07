import bcrypt from "bcryptjs";
import { Router } from "express";
import { dbFail } from "../data/dbError.js";
import { supabase } from "../data/store.js";
import { mapAdmin } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate, adminUserSchema } from "../middleware/validateMiddleware.js";

const router = Router();
const { hash } = bcrypt;

/** Liste des administrateurs secondaires (protégée dans app.js par requireSuperAdmin). */
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase
      .from("admin_users")
      .select("id, email, name, role, created_at")
      .order("created_at", { ascending: false });
    if (error) return res.status(500).json({ error: "Impossible de charger les administrateurs." });
    res.json((data || []).map(mapAdmin));
  }),
);

router.post(
  "/",
  validate(adminUserSchema),
  asyncHandler(async (req, res) => {
    const { email, password, name, role } = req.body;

    const { data: existing } = await supabase
      .from("admin_users")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (existing) return res.status(409).json({ error: "Cet e-mail est déjà utilisé." });

    const passwordHash = await hash(password, 12);
    const { data, error } = await supabase
      .from("admin_users")
      .insert({ email, password_hash: passwordHash, name, role })
      .select("id, email, name, role, created_at")
      .single();
    if (error) return dbFail(res, error, "Erreur lors de la création du compte.", {
      conflictMessage: "Cet e-mail est déjà utilisé.",
    });
    res.status(201).json(mapAdmin(data));
  }),
);

/** Révocation d'un accès administratif. */
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    // Le compte fallback (admin par variable d'env) ne peut pas gérer les autres admins
    if (req.user?.adminId === "fallback") {
      return res.status(403).json({ error: "Compte de secours : gestion des admins interdite." });
    }
    if (req.params.id === req.user?.adminId) {
      return res.status(400).json({ error: "Impossible de supprimer son propre compte." });
    }
    const { error } = await supabase.from("admin_users").delete().eq("id", req.params.id);
    if (error) return res.status(500).json({ error: "Impossible de supprimer le compte." });
    res.status(204).end();
  }),
);

export default router;
