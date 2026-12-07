import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { env } from "../config/env.js";
import { supabase } from "../data/store.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, refreshSchema } from "../middleware/validateMiddleware.js";
import { issueTokenPair, revokeToken, verifyToken } from "../security/jwt.js";
import { revoke } from "../security/tokenBlacklist.js";

const router = Router();
const { compare } = bcrypt;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de tentatives de connexion. Réessayez dans 15 minutes." },
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de rafraîchissements. Réessayez plus tard." },
});

// Lazy-initialized dummy hash for constant-time comparison when no fallback account exists.
// Generated once on first use to avoid recomputation on every restart (which would break timing consistency).
let dummyHashPromise = null;
function getDummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash(randomBytes(32).toString("hex"), 10);
  }
  return dummyHashPromise;
}

const emailSchema = z.string().trim().toLowerCase().email().max(160);
const passwordSchema = z.string().min(1).max(128);

/** Connexion admin : Supabase d'abord, secours environnement ensuite. */
router.post(
  "/login",
  loginLimiter,
  asyncHandler(async (req, res) => {
    const emailResult = emailSchema.safeParse(req.body?.email);
    const passwordResult = passwordSchema.safeParse(req.body?.password);
    if (!emailResult.success || !passwordResult.success) {
      return res.status(400).json({ error: "E-mail et mot de passe requis." });
    }
    const email = emailResult.data;
    const password = passwordResult.data;

    let admin = null;
    try {
      const { data, error } = await supabase
        .from("admin_users")
        .select("id, email, password_hash, name, role")
        .eq("email", email)
        .maybeSingle();
      if (!error && data) admin = data;
    } catch {
      /* Supabase indisponible : on tente le secours ci-dessous. */
    }

    if (admin) {
      const valid = await compare(password, admin.password_hash || (await getDummyHash()));
      if (!valid) return res.status(401).json({ error: "Identifiants invalides" });
      const user = {
        email: admin.email,
        role: admin.role || "admin",
        adminId: admin.id,
      };
      return res.json({ authenticated: true, name: admin.name || "Administrateur", ...user, ...issueTokenPair(user) });
    }

    // Constant-time fallback check: always run bcrypt.compare first, THEN verify email.
    // This prevents timing-based enumeration of the fallback admin email.
    const dummyHash = await getDummyHash();
    const fallbackHash = env.adminPasswordHash || dummyHash;
    const fallbackValid = await compare(password, fallbackHash);
    // Only after constant-time comparison, check if fallback account exists and email matches.
    if (!env.adminPasswordHash || email !== env.adminEmail || !fallbackValid) {
      return res.status(401).json({ error: "Identifiants invalides" });
    }

    const user = { email: env.adminEmail, role: "admin", adminId: "fallback" };
    return res.json({ authenticated: true, name: "Aminata", ...user, ...issueTokenPair(user) });
  }),
);

/** Rafraîchissement d'un jeton d'accès avec rotation du jeton de rafraîchissement. */
router.post(
  "/refresh",
  refreshLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    let payload;
    try {
      payload = await verifyToken(req.body.refreshToken, "refresh");
    } catch {
      return res.status(401).json({ error: "Jeton de rafraîchissement invalide" });
    }

    if (payload.adminId && payload.adminId !== "fallback") {
      const { data, error } = await supabase
        .from("admin_users")
        .select("id")
        .eq("id", payload.adminId)
        .maybeSingle();
      if (error || !data) return res.status(401).json({ error: "Compte supprimé ou désactivé" });
    }

    const user = { email: payload.email, role: "admin", adminId: payload.adminId };
    if (payload.adminId && payload.adminId !== "fallback") {
      const { data } = await supabase
        .from("admin_users")
        .select("role")
        .eq("id", payload.adminId)
        .maybeSingle();
      user.role = data?.role || "admin";
    }

    await revokeToken(req.body.refreshToken);
    res.json({ authenticated: true, ...user, ...issueTokenPair(user) });
  }),
);

/** Déconnexion : révocation immédiate des jetons fournis. */
router.post(
  "/logout",
  authenticateToken,
  asyncHandler(async (req, res) => {
    await revoke(req.user.jti, req.user.exp * 1000);
    const refreshToken = typeof req.body?.refreshToken === "string" ? req.body.refreshToken : null;
    if (refreshToken) await revokeToken(refreshToken);
    res.json({ ok: true });
  }),
);

export default router;
