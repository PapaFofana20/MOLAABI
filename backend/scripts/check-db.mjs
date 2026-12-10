/**
 * Sonde de diagnostic base de données.
 *
 * Vérifie que chaque table attendue par le backend est lisible avec la clé
 * service_role, et affiche le code Postgres réel en cas d'échec (42501 =
 * droits GRANT manquants, 42P01 = table absente).
 *
 * Les tables issues des migrations les plus récentes sont testées elles aussi :
 * `order_notifications` manquait en production sans que rien ne le signale, et
 * la file de reprise des notifications WhatsApp restait donc inactive.
 *
 * Usage : npm run check:db
 */
import "dotenv/config";
import { supabase } from "../src/data/store.js";

/** table → migration qui la crée (affiché si elle est absente). */
const TABLES = {
  categories: "20261207000002_fix_service_role_grants_and_schema.sql",
  products: "20261207000002_fix_service_role_grants_and_schema.sql",
  orders: "20261207000002_fix_service_role_grants_and_schema.sql",
  order_items: "20261207000002_fix_service_role_grants_and_schema.sql",
  settings: "20261207000002_fix_service_role_grants_and_schema.sql",
  admin_users: "20261207000002_fix_service_role_grants_and_schema.sql",
  revoked_tokens: "20261207000000_create_revoked_tokens.sql",
  idempotency_keys: "20261208000001_order_idempotency.sql",
  order_notifications: "20261209000000_order_notification_queue.sql",
};

const ok = (s) => `\x1b[32m${s}\x1b[0m`;
const ko = (s) => `\x1b[31m${s}\x1b[0m`;

let failures = 0;

for (const [table, migration] of Object.entries(TABLES)) {
  const { error } = await supabase.from(table).select("*").limit(1);
  if (error) {
    failures += 1;
    console.log(`${ko("KO")} ${table.padEnd(20)} ${error.code} — ${error.message}`);
    if (error.hint) console.log(`   ${error.hint}`);
    if (error.code === "42P01") console.log(`   → migration à appliquer : backend/supabase/migrations/${migration}`);
    if (error.code === "42501") console.log("   → appliquer 20261207000002_fix_service_role_grants_and_schema.sql");
  } else {
    console.log(`${ok("OK")} ${table.padEnd(20)}`);
  }
}

if (failures > 0) {
  console.log(`\n${failures} table(s) inaccessible(s) : voir la migration indiquée pour chacune.`);
  process.exit(1);
}

console.log("\nToutes les tables sont accessibles.");
