export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "Route introuvable" });
}

export function errorHandler(err, _req, res, _next) {
  console.error("[API Error]", err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Erreur interne du serveur",
  });
}
