import { verifyToken } from "../security/jwt.js";

/**
 * Middleware d'authentification JWT.
 * Le token est attendu dans l'en-tête Authorization: Bearer <token>.
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const parts = typeof authHeader === "string" ? authHeader.split(" ") : [];
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    res.setHeader("WWW-Authenticate", "Bearer");
    return res.status(401).json({ error: "Authentification requise" });
  }

  try {
    req.user = verifyToken(parts[1], "access");
    return next();
  } catch (err) {
    res.setHeader("WWW-Authenticate", "Bearer");
    const status = err.status === 401 ? 401 : 403;
    return res.status(status).json({ error: "Token invalide ou expiré" });
  }
}

/** Contrôle d'autorisation : le rôle doit être porté par le jeton vérifié. */
export function requireRole(...roles) {
  const allowed = new Set(roles);
  return (req, res, next) => {
    if (!req.user || !allowed.has(req.user.role)) {
      return res.status(403).json({ error: "Accès refusé : privilèges insuffisants" });
    }
    return next();
  };
}

export const ADMIN_ROLES = ["admin", "adg", "manager"];
export const requireAdminRole = requireRole(...ADMIN_ROLES);
export const requireSuperAdmin = requireRole("admin");
