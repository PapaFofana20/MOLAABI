import { Router } from "express";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { hash } = require("bcryptjs");
import { authenticateToken } from "../middleware/authMiddleware.js";
import { supabase } from "../data/store.js";

const router = Router();

/**
 * Créer un nouvel administrateur secondaire (ADG, gérant, etc.).
 * Protégé : seul un admin authentifié peut créer un autre accès.
 */
router.post("/", authenticateToken, async (req, res) => {
  const { email, password, name, role = "admin" } = req.body ?? {};

  if (!email || !password || !name) {
    return res.status(400).json({ error: "E-mail, mot de passe et nom requis." });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: "Le mot de passe doit contenir au moins 6 caractères." });
  }

  const { data: existing } = await supabase
    .from("admin_users")
    .select("id")
    .eq("email", email)
    .single();

  if (existing) {
    return res.status(409).json({ error: "Cet e-mail est déjà utilisé." });
  }

  const passwordHash = await hash(password, 10);

  const { data, error } = await supabase
    .from("admin_users")
    .insert({ email, password_hash: passwordHash, name, role })
    .select("id, email, name, role, created_at")
    .single();

  if (error) {
    return res.status(500).json({ error: "Erreur lors de la création du compte." });
  }

  res.status(201).json(data);
});

export default router;
