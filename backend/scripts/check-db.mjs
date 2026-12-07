/**
 * Sonde de diagnostic base de données.
 *
 * Vérifie que chaque table attendue par le backend est lisible avec la clé
 * service_role, et affiche le code Postgres réel en cas d'échec (42501 =
 * droits GRANT manquants, 42P01 = table absente).
 *
 * Usage : npm run check:db
 */
import "dotenv/config";
import { supabase } from "../src/data/store.js";

const TABLES = [
  "categories",
  "products",
  "orders",
  "order_items",
  "settings",
  "admin_users",
  "revoked_tokens",
];

const ok = (s) => `\x1b[32m${s}\x1b[0m`;
const ko = (s) => `\x1b[31m${s}\x1b[0m`;

let failures = 0;

for (const table of TABLES) {
  const { error } = await supabase.from(table).select("*").limit(1);
  if (error) {
    failures += 1;
    console.log(`${ko("KO")} ${table.padEnd(16)} ${error.code} — ${error.message}`);
    if (error.hint) console.log(`   ${error.hint}`);
  } else {
    console.log(`${ok("OK")} ${table.padEnd(16)}`);
  }
}

if (failures > 0) {
  console.log(
    `\n${failures} table(s) inaccessible(s). Si le code est 42501, appliquez la migration :\n` +
      "  backend/supabase/migrations/20261207000002_fix_service_role_grants_and_schema.sql",
  );
  process.exit(1);
}

console.log("\nToutes les tables sont accessibles.");
