/**
 * Journalise l'erreur PostgreSQL/Supabase réelle et renvoie une réponse générique.
 *
 * Les routes répondaient 500 avec un message fixe sans jamais logger l'erreur
 * Supabase : une erreur 42501 (droits GRANT manquants) restait donc invisible
 * côté serveur. Ce helper centralise le log et traduit les codes Postgres
 * courants en statuts HTTP pertinents.
 */

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";
const PERMISSION_DENIED = "42501";

export function dbFail(res, error, fallbackMessage, { conflictMessage, invalidMessage } = {}) {
  console.error(
    "[DB Error]",
    error?.code ?? "?",
    error?.message ?? error,
    error?.details ? `| details: ${error.details}` : "",
    error?.hint ? `| hint: ${error.hint}` : "",
  );

  switch (error?.code) {
    case UNIQUE_VIOLATION:
      return res.status(409).json({ error: conflictMessage || "Cet enregistrement existe déjà." });
    case FOREIGN_KEY_VIOLATION:
      return res.status(400).json({ error: invalidMessage || "Référence invalide." });
    case PERMISSION_DENIED:
      // Configuration base : on n'expose pas le détail (table, rôle) au client.
      return res.status(500).json({ error: "Configuration base de données incomplète." });
    default:
      return res.status(500).json({ error: fallbackMessage });
  }
}
