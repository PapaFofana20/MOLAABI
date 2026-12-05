import { Router } from "express";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { sign } = require("jsonwebtoken");
import { compare } from "bcryptjs";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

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

router.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: "E-mail et mot de passe requis." });
  }

  const isValid =
    email === env.adminEmail && (await compare(password, env.adminPasswordHash));

  if (!isValid) {
    return res.status(401).json({ error: "Identifiants invalides" });
  }

  const token = sign(
    { email: env.adminEmail, role: "admin" },
    env.jwtSecret,
    { expiresIn: "24h" }
  );

  return res.json({
    authenticated: true,
    email: env.adminEmail,
    name: "Aminata",
    token,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });
});

export default router;
