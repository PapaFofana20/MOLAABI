import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { isRevoked, revoke } from "./tokenBlacklist.js";

const signOptions = (expiresIn) => ({
  algorithm: "HS256",
  expiresIn,
  issuer: env.jwtIssuer,
  audience: env.jwtAudience,
  jwtid: randomUUID(),
});

export function signAccessToken(user) {
  return jwt.sign(
    { email: user.email, role: user.role, adminId: user.adminId, type: "access" },
    env.jwtSecret,
    signOptions(env.jwtExpiresIn),
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { email: user.email, adminId: user.adminId, type: "refresh" },
    env.jwtSecret,
    signOptions(env.refreshExpiresIn),
  );
}

export function issueTokenPair(user) {
  return {
    token: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    expiresAt: new Date(Date.now() + msFromNow(env.jwtExpiresIn)).toISOString(),
  };
}

function msFromNow(value) {
  const raw = String(value).trim();
  const match = /^(\d+)([smhd])$/.exec(raw);
  // jsonwebtoken accepte aussi un nombre de secondes sous forme de chaîne.
  if (!match) return /^\d+$/.test(raw) ? Number(raw) * 1000 : 15 * 60 * 1000;
  const amount = Number(match[1]);
  const factor = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  return amount * factor;
}

export { msFromNow };

/** Vérifie signature, audience, émetteur, type et révocation. */
export async function verifyToken(token, expectedType = "access") {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });
  } catch (err) {
    // Normaliser l'erreur pour le middleware
    const error = new Error(err.message);
    error.name = err.name; // 'TokenExpiredError', 'JsonWebTokenError', etc.
    error.status = err.name === "TokenExpiredError" ? 401 : 403;
    throw error;
  }

  if (payload.type !== expectedType) {
    const error = new Error("Type de jeton invalide");
    error.status = 401;
    throw error;
  }

  if (await isRevoked(payload.jti)) {
    const error = new Error("Jeton révoqué");
    error.status = 401;
    throw error;
  }

  return payload;
}

/**
 * Révoque un jeton après avoir vérifié sa signature.
 * Empêche la révocation arbitraire via jwt.decode() non vérifié (H-03).
 * Une erreur de persistance est propagée : le appelant ne doit jamais croire
 * qu'un jeton a été révoqué alors que l'écriture a échoué.
 */
export async function revokeToken(token, expectedType = null) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });
  } catch {
    // Jeton invalide ou expiré : rien à révoquer (déjà inutilisable).
    return;
  }
  if (expectedType && payload?.type !== expectedType) return;
  if (payload?.jti && payload?.exp) {
    await revoke(payload.jti, payload.exp * 1000);
  }
}
