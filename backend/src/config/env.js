import "dotenv/config";

function required(name, fallback = null) {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Variable d'environnement requise manquante : ${name}`);
  }
  return value;
}

/** Vérifie l'entropie minimale d'un secret (au moins 20 caractères uniques sur 32+). */
function validateEntropy(secret, minUnique = 20) {
  const uniqueChars = new Set(secret).size;
  if (uniqueChars < minUnique) {
    throw new Error(`JWT_SECRET entropie insuffisante : ${uniqueChars} caractères uniques (minimum ${minUnique}). Générez avec: openssl rand -base64 48`);
  }
}

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET doit contenir au moins 32 caractères");
}
validateEntropy(jwtSecret);

const isProduction = process.env.NODE_ENV === "production";

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || "development",
  // En production l'origine doit être explicite : un défaut localhost
  // autoriserait silencieusement l'origine de développement (M-23).
  corsOrigin: isProduction ? required("CORS_ORIGIN") : required("CORS_ORIGIN", "http://localhost:5173"),
  adminEmail: required("ADMIN_EMAIL", "admin@molaabi.com").trim().toLowerCase(),
  // Optionnel : l'authentification principale utilise la table Supabase admin_users.
  adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || null,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  jwtIssuer: "molaabi-backend",
  jwtAudience: "molaabi-admin",
  trustProxy: process.env.TRUST_PROXY === "true",
  // Notification WhatsApp du gérant à chaque commande (CallMeBot).
  // Optionnel : sans ces valeurs, l'envoi est simplement désactivé.
  whatsappAlertPhone: (process.env.WHATSAPP_ALERT_PHONE || "").trim() || null,
  whatsappAlertApikey: (process.env.WHATSAPP_ALERT_APIKEY || "").trim() || null,
};
