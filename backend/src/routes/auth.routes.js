import { Router } from "express";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { sign } = require("jsonwebtoken");
import { compare } from "bcryptjs";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
import { supabase } from "../data/store.js";

const router = Router();

/**
 * Rate limiting sur la route de login : 5 tentatives par 15 minutes par IP.
 * Protège contre les attaques par force brute.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: "Trop de tentatives de connexion. Réessayez dans 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Connexion administrateur : essaie d'abord Supabase (table admin_users),
 * puis bascule sur les variables d'environnement en fallback.
 */
router.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: "E-mail et mot de passe requis." });
  }

  // 1. Tentative via Supabase (table admin_users)
  try {
    const { data: admin, error } = await supabase
      .from("admin_users")
      .select("id, email, password_hash, name, role")
      .eq("email", email)
      .single();

    if (!error && admin) {
      const isValid = await compare(password, admin.password_hash);
      if (isValid) {
        const token = sign(
          { email: admin.email, role: admin.role, adminId: admin.id },
          env.jwtSecret,
          { expiresIn: "24h" }
        );
        return res.json({
          authenticated: true,
          email: admin.email,
          name: admin.name,
          role: admin.role,
          token,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        });
      }
    }
  } catch {
    // Supabase indisponible ou table inexistante : on passe au fallback ci-dessous
  }

  // 2. Fallback : variables d'environnement (admin principal par défaut)
  const isFallbackValid =
    email === env.adminEmail && (await compare(password, env.adminPasswordHash));

  if (!isFallbackValid) {
    return res.status(401).json({ error: "Identifiants invalides" });
  }

  const token = sign(
    { email: env.adminEmail, role: "admin", adminId: "fallback" },
    env.jwtSecret,
    { expiresIn: "24h" }
  );

  return res.json({
    authenticated: true,
    email: env.adminEmail,
    name: "Aminata",
    role: "admin",
    token,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });
});

export default router;
