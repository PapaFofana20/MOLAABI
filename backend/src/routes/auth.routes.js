import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { env } from "../config/env.js";
import { supabase } from "../data/store.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate, refreshSchema } from "../middleware/validateMiddleware.js";
import { issueTokenPair, msFromNow, revokeToken, verifyToken } from "../security/jwt.js";
import { revoke, revokeOnce } from "../security/tokenBlacklist.js";

const router = Router();
const { compare } = bcrypt;

const REFRESH_COOKIE = "molaabi_refresh";
// Même durée que le jeton lui-même : un cookie plus long ou plus court que le
// JWT produisait des sessions incohérentes.
const REFRESH_MAX_AGE_MS = msFromNow(env.refreshExpiresIn);
const isProduction = env.nodeEnv === "production";

function refreshCookieAttributes(value = "", maxAge = 0) {
  const attributes = [
    `${REFRESH_COOKIE}=${encodeURIComponent(value)}`,
    "Path=/api/auth",
    "HttpOnly",
    // En production, le front (molaabi.onrender.com) et l'API
    // (molaabi-backend.onrender.com) sont deux sites distincts : onrender.com
    // figure dans la Public Suffix List. SameSite=Lax empêcherait alors le
    // cookie d'accompagner les requêtes de rafraîchissement, ce qui déconnecte
    // l'administrateur dès l'expiration du jeton d'accès (15 min).
    `SameSite=${isProduction ? "None" : "Lax"}`,
    `Max-Age=${Math.floor(maxAge / 1000)}`,
  ];
  if (isProduction) attributes.push("Secure");
  return attributes.join("; ");
}

function setRefreshCookie(res, token) {
  res.setHeader("Set-Cookie", refreshCookieAttributes(token, REFRESH_MAX_AGE_MS));
}

function clearRefreshCookie(res) {
  res.setHeader("Set-Cookie", refreshCookieAttributes("", 0));
}

function refreshFromCookie(req) {
  const header = req.headers.cookie;
  if (typeof header !== "string") return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== REFRESH_COOKIE) continue;
    const value = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}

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

/**
 * Protection anti-CSRF des routes qui s'appuient sur le cookie httpOnly.
 * En production le cookie est `SameSite=None` (deux origines distinctes) : sans
 * ce contrôle, un site tiers pouvait forcer une rotation de jeton ou une
 * déconnexion (audit 2026-12-10).
 * Une requête sans en-tête `Origin` (curl, health-check, app native) reste
 * acceptée : elle ne peut pas porter de cookie de navigateur.
 */
function requireTrustedOrigin(req, res, next) {
  const origin = req.headers.origin;
  if (origin === undefined) return next();
  if (origin === env.corsOrigin) return next();
  return res.status(403).json({ error: "Origine non autorisée" });
}

// Hash factice initialisé paresseusement pour une comparaison en temps constant.
// Même coût (12) que les hash réellement stockés : un coût différent rendait la
// réponse mesurablement plus rapide quand l'e-mail n'existait pas (énumération).
let dummyHashPromise = null;
function getDummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash(randomBytes(32).toString("hex"), 12);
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
        // Rôle invalide inattendu : privilège minimal plutôt qu'admin par défaut.
        role: ["admin", "adg", "manager"].includes(admin.role) ? admin.role : "manager",
        adminId: admin.id,
      };
      const { token, refreshToken, expiresAt } = issueTokenPair(user);
      setRefreshCookie(res, refreshToken);
      return res.json({ authenticated: true, name: admin.name || "Administrateur", ...user, token, expiresAt });
    }

    // Comparaison en temps constant avant toute vérification d'email (anti-énumération).
    const dummyHash = await getDummyHash();
    const fallbackHash = env.adminPasswordHash || dummyHash;
    const fallbackValid = await compare(password, fallbackHash);
    if (!env.adminPasswordHash || email !== env.adminEmail || !fallbackValid) {
      return res.status(401).json({ error: "Identifiants invalides" });
    }

    const user = { email: env.adminEmail, role: "admin", adminId: "fallback" };
    const { token, refreshToken, expiresAt } = issueTokenPair(user);
    setRefreshCookie(res, refreshToken);
    return res.json({ authenticated: true, name: "Aminata", ...user, token, expiresAt });
  }),
);

/** Rafraîchissement avec rotation, le refresh token étant porté par un cookie httpOnly. */
router.post(
  "/refresh",
  refreshLimiter,
  requireTrustedOrigin,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const refreshToken =
      typeof req.body?.refreshToken === "string" ? req.body.refreshToken : refreshFromCookie(req);
    if (!refreshToken) return res.status(401).json({ error: "Jeton de rafraîchissement invalide" });

    let payload;
    try {
      payload = await verifyToken(refreshToken, "refresh");
    } catch {
      return res.status(401).json({ error: "Jeton de rafraîchissement invalide" });
    }

    const isFallback = !payload.adminId || payload.adminId === "fallback";
    let role = "manager"; // privilège minimal par défaut (fail-closed)

    if (isFallback) {
      // Le compte de secours (variables d'environnement) est toujours
      // super-administrateur : sans cette ligne, il était rétrogradé en
      // « manager » après 15 min et perdait l'accès à la gestion des comptes.
      // Mais s'il a été retiré de la configuration, ses anciens refresh tokens
      // ne doivent plus produire de jeton admin.
      if (!env.adminPasswordHash) {
        return res.status(401).json({ error: "Compte de secours désactivé" });
      }
      role = "admin";
    } else {
      const { data: account, error: accountError } = await supabase
        .from("admin_users")
        .select("id, role")
        .eq("id", payload.adminId)
        .maybeSingle();
      if (accountError || !account) {
        return res.status(401).json({ error: "Compte supprimé ou désactivé" });
      }
      role = ["admin", "adg", "manager"].includes(account.role) ? account.role : "manager";
    }

    const user = { email: payload.email, role, adminId: payload.adminId };

    // Rotation atomique : l'insertion du JTI révoqué échoue si un autre appel
    // a déjà tourné ce même refresh token. Sans cela, deux refresh concurrents
    // pouvaient tous deux émettre un nouveau couple de jetons.
    const rotated = await revokeOnce(payload.jti, payload.exp * 1000);
    if (!rotated) {
      return res.status(401).json({ error: "Jeton de rafraîchissement déjà utilisé" });
    }

    const { token, refreshToken: newRefreshToken, expiresAt } = issueTokenPair(user);
    setRefreshCookie(res, newRefreshToken);
    res.json({ authenticated: true, ...user, token, expiresAt });
  }),
);

/**
 * Déconnexion : révocation des jetons fournis.
 * N'exige plus un access token valide : le cookie httpOnly suffit, ce qui
 * permet de déconnecter proprement même après expiration du jeton d'accès.
 */
router.post(
  "/logout",
  requireTrustedOrigin,
  asyncHandler(async (req, res) => {
    const refreshToken =
      typeof req.body?.refreshToken === "string" ? req.body.refreshToken : refreshFromCookie(req);

    let refreshPayload = null;
    if (refreshToken) {
      try {
        refreshPayload = await verifyToken(refreshToken, "refresh");
      } catch {
        /* jeton invalide : rien à révoquer */
      }
    }

    let accessPayload = null;
    const authHeader = req.headers["authorization"];
    const parts = typeof authHeader === "string" ? authHeader.split(" ") : [];
    if (parts.length === 2 && parts[0] === "Bearer" && parts[1]) {
      try {
        accessPayload = await verifyToken(parts[1], "access");
      } catch {
        /* jeton invalide : rien à révoquer */
      }
    }

    if (!refreshPayload && !accessPayload) {
      return res.status(401).json({ error: "Aucune session à révoquer" });
    }

    // La révocation est une opération de sécurité « best effort » : si la base
    // est indisponible, on ne doit JAMAIS laisser le cookie en place, sinon la
    // session se ressuscite au rechargement suivant (audit 2026-12-10).
    try {
      if (accessPayload?.jti) await revoke(accessPayload.jti, accessPayload.exp * 1000);
      if (refreshToken) await revokeToken(refreshToken, "refresh");
    } catch (error) {
      console.error("[Auth] Logout revocation failed (cookie cleared anyway):", error?.message ?? error);
    } finally {
      clearRefreshCookie(res);
    }

    res.json({ ok: true });
  }),
);

export default router;
