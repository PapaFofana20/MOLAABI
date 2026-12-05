import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { verify } = require("jsonwebtoken");
import { env } from "../config/env.js";

/**
 * Middleware d'authentification JWT.
 * Protège les routes administratives : un token valide est requis.
 * Le token est attendu dans l'en-tête Authorization: Bearer <token>.
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Authentification requise" });
  }

  verify(token, env.jwtSecret, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Token invalide ou expiré" });
    }
    req.user = user;
    next();
  });
}
