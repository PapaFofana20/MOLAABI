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

/**
 * Colonne présente ? Seul l'erreur Postgres `42703` (undefined_column) prouve
 * son absence. Une panne réseau ou un défaut de droits ne doit pas désactiver
 * la fonctionnalité : retourner `false` à tort faisait cesser d'écrire
 * `history` et `category_id` pendant 60 s.
 */
export async function hasColumn(table, column) {
  const key = `${table}.${column}`;
  const cached = readCached(key);
  if (cached !== null) return cached;

  const { error } = await supabase.from(table).select(column).limit(1);
  const present = !error || error.code !== "42703";
  if (!present) {
    writeCached(key, false);
    console.warn(`[SchemaCaps] Colonne ${key} absente — appliquer la migration 20261208000000.`);
  } else if (error) {
    // Erreur transitoire : on ne mémorise rien pour re-tester au prochain appel.
    console.warn(`[SchemaCaps] Vérification de ${key} impossible (${error.code ?? "?"}) : fonctionnalité maintenue.`);
  } else {
    writeCached(key, true);
  }
  return present;
}

/** Vérifie qu'une table optionnelle existe et est lisible. */
export async function hasTable(table) {
  const key = `table:${table}`;
  const cached = readCached(key);
  if (cached !== null) return cached;

  const { error } = await supabase.from(table).select("*").limit(1);
  // Seul `42P01` prouve que la table n'existe pas ; `42501` signifie que les
  // droits manquent mais que la table est bien là.
  const present = !error || error.code !== "42P01";
  if (!present) {
    writeCached(key, false);
    console.warn(`[SchemaCaps] Table ${table} absente — appliquer la migration 20261208000001.`);
  } else if (error) {
    console.warn(`[SchemaCaps] Vérification de la table ${table} impossible (${error.code ?? "?"}) : fonctionnalité maintenue.`);
  } else {
    writeCached(key, true);
  }
  return present;
}
