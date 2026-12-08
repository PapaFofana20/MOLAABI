/**
 * Détection paresseuse de colonnes/tables optionnelles.
 * Permet au backend de continuer à fonctionner si une migration SQL n'a pas
 * encore été appliquée, en désactivant uniquement les fonctionnalités qui en
 * dépendent.
 *
 * Les résultats négatifs expirent après NEGATIVE_TTL_MS : appliquer une
 * migration active donc la fonctionnalité sans redémarrage du processus.
 */
import { supabase } from "./store.js";

const NEGATIVE_TTL_MS = 60_000;
const capabilities = new Map(); // clé -> { present: boolean, expires: number }

function readCached(key) {
  const hit = capabilities.get(key);
  if (!hit) return null;
  if (!hit.present && hit.expires <= Date.now()) {
    capabilities.delete(key);
    return null;
  }
  return hit.present;
}

function writeCached(key, present) {
  // Les résultats positifs restent valables ; les négatifs sont re-testés.
  capabilities.set(key, { present, expires: present ? Infinity : Date.now() + NEGATIVE_TTL_MS });
}

export async function hasColumn(table, column) {
  const key = `${table}.${column}`;
  const cached = readCached(key);
  if (cached !== null) return cached;

  const { error } = await supabase.from(table).select(column).limit(1);
  const present = !error;
  writeCached(key, present);
  if (!present) {
    console.warn(`[SchemaCaps] Colonne ${key} absente — appliquer la migration 20261208000000.`);
  }
  return present;
}

/** Vérifie qu'une table optionnelle existe et est lisible. */
export async function hasTable(table) {
  const key = `table:${table}`;
  const cached = readCached(key);
  if (cached !== null) return cached;

  const { error } = await supabase.from(table).select("*").limit(1);
  // 42P01 = relation inexistante ; 42501 = droits manquants (la table existe).
  const present = !error || error.code === "42501";
  writeCached(key, present);
  if (!present) {
    console.warn(`[SchemaCaps] Table ${table} absente — appliquer la migration 20261208000001.`);
  }
  return present;
}
