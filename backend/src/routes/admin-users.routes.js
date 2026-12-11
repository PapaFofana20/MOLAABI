import bcrypt from "bcryptjs";
import { Router } from "express";
import { env } from "../config/env.js";
import { dbFail } from "../data/dbError.js";
import { supabase } from "../data/store.js";
import { mapAdmin } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate, adminUserSchema } from "../middleware/validateMiddleware.js";
import { isUuid } from "../middleware/validateParams.js";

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
    // Cohérence avec DELETE : le compte de secours ne peut pas gérer les admins.
    if (req.user?.adminId === "fallback") {
      return res.status(403).json({ error: "Compte de secours : gestion des admins interdite." });
    }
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

/**
 * Sérialise les suppressions de comptes dans ce processus.
 * Deux DELETE concurrents pouvaient tous deux constater « il reste 2 admins »
 * puis supprimer les deux derniers. Une contrainte en base reste nécessaire
 * pour couvrir plusieurs instances.
 */
let adminDeleteQueue = Promise.resolve();
function withAdminDeleteLock(task) {
  const run = adminDeleteQueue.then(task, task);
  adminDeleteQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** Révocation d'un accès administratif. */
router.delete(
  "/:id",
  asyncHandler(async (req, res) =>
    withAdminDeleteLock(async () => {
      // Le compte fallback (admin par variable d'env) ne peut pas gérer les autres admins
      if (req.user?.adminId === "fallback") {
        return res.status(403).json({ error: "Compte de secours : gestion des admins interdite." });
      }
      if (req.params.id === req.user?.adminId) {
        return res.status(400).json({ error: "Impossible de supprimer son propre compte." });
      }
      // Sans ce garde-fou, un identifiant non UUID atteignait Postgres (22P02)
      // et produisait un 500 au lieu d'un 400.
      if (!isUuid(req.params.id)) {
        return res.status(400).json({ error: "Identifiant invalide" });
      }

      // Garde-fou : sans compte administrateur ni compte de secours configuré,
      // le back-office deviendrait définitivement inaccessible.
      const hasFallback = Boolean(env.adminPasswordHash);
      if (!hasFallback) {
        const { data: target, error: targetError } = await supabase
          .from("admin_users")
          .select("id, role")
          .eq("id", req.params.id)
          .maybeSingle();
        if (targetError) return res.status(500).json({ error: "Impossible de supprimer le compte." });
        if (!target) return res.status(404).json({ error: "Compte introuvable." });

        if (target.role === "admin") {
          const { count, error: countError } = await supabase
            .from("admin_users")
            .select("id", { count: "exact", head: true })
            .eq("role", "admin");
          if (countError) return res.status(500).json({ error: "Impossible de supprimer le compte." });
          if ((count ?? 0) <= 1) {
            return res.status(409).json({
              error: "Impossible de supprimer le dernier administrateur : le back-office deviendrait inaccessible.",
            });
          }
        }
      }

      const { data: deleted, error } = await supabase
        .from("admin_users")
        .delete()
        .eq("id", req.params.id)
        .select("id");
      if (error) return res.status(500).json({ error: "Impossible de supprimer le compte." });
      if (!deleted?.length) return res.status(404).json({ error: "Compte introuvable." });
      return res.status(204).end();
    }),
  ),
);

export default router;
