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
  const match = /^(\d+)([smhd])$/.exec(String(value));
  if (!match) return 15 * 60 * 1000;
  const amount = Number(match[1]);
  const factor = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  return amount * factor;
}

/** Vérifie signature, audience, émetteur, type et révocation. */
export function verifyToken(token, expectedType = "access") {
  const payload = jwt.verify(token, env.jwtSecret, {
    algorithms: ["HS256"],
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
  });
  if (payload.type !== expectedType) {
    const error = new Error("Type de jeton invalide");
    error.status = 401;
    throw error;
  }
  if (isRevoked(payload.jti)) {
    const error = new Error("Jeton révoqué");
    error.status = 401;
    throw error;
  }
  return payload;
}

/** Révoque un jeton (et son jti) en utilisant sa date d'expiration. */
export function revokeToken(token) {
  try {
    const payload = jwt.decode(token);
    if (payload?.jti && payload?.exp) revoke(payload.jti, payload.exp * 1000);
  } catch {
    /* jeton illisible : rien à révoquer */
  }
}
