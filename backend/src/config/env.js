import "dotenv/config";

function required(name, fallback = null) {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Variable d'environnement requise manquante : ${name}`);
  }
  return value;
}

/**
 * Vérifie l'entropie minimale d'un secret.
 *
 * L'ancien comptage de caractères uniques rejetait un secret hexadécimal fort
 * (64 caractères = au plus 16 symboles distincts) alors qu'il fait 256 bits.
 * On estime donc l'entropie de Shannon : elle accepte aussi bien l'hexadécimal
 * que le base64, et rejette les chaînes répétitives.
 */
function shannonBits(secret) {
  const counts = new Map();
  for (const char of secret) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bitsPerChar = 0;
  for (const count of counts.values()) {
    const probability = count / secret.length;
    bitsPerChar -= probability * Math.log2(probability);
  }
  return bitsPerChar * secret.length;
}

function validateEntropy(secret, minBits = 150) {
  const bits = shannonBits(secret);
  if (bits < minBits) {
    throw new Error(
      `JWT_SECRET entropie insuffisante (~${Math.round(bits)} bits, minimum ${minBits}). ` +
        "Générez avec: openssl rand -base64 48 (ou openssl rand -hex 32)",
    );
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
