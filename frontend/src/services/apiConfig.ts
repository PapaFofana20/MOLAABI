/** Configuration unique de l'API : aucune URL codée en dur ailleurs dans le code. */
const configuredBase = (import.meta.env.VITE_API_URL || "").trim();

/** Vrai uniquement si l'URL de l'API a été explicitement configurée. */
export function isApiConfigured(): boolean {
  return configuredBase.length > 0;
}

export const API_BASE = configuredBase.replace(/\/+$/, "");

export const apiUrl = (path: string): string => `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

if (!isApiConfigured()) {
  // En production l'API peut être servie par un reverse proxy sur la même origine.
  const message =
    "[MOLAABI] VITE_API_URL n'est pas défini : les appels API utilisent l'origine courante (reverse proxy attendu en production).";
  if (import.meta.env.PROD) {
    console.error(`${message} Si aucun proxy /api n'est configuré, la boutique ne pourra charger aucune donnée.`);
  } else {
    console.warn(message);
  }
}
