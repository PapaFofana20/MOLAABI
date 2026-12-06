export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "Route introuvable" });
}

export function errorHandler(err, req, res, _next) {
  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600 ? err.status : 500;

  if (status >= 500) {
    console.error("[API Error]", req.method, req.originalUrl, err);
  }

  // En production, aucun détail interne (tables, colonnes, requêtes) n'est exposé.
  const message = status >= 500 ? "Erreur interne du serveur" : err.message || "Erreur de requête";
  res.status(status).json({ error: message });
}
