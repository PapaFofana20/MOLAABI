/** Configuration unique de l'API : aucune URL codée en dur ailleurs dans le code. */
export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const apiUrl = (path: string): string => `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
