/**
 * Vérification comportementale de la détection de tables optionnelles.
 *
 * Régression corrigée le 2026-12-11 : `hasTable` ne reconnaissait que le code
 * Postgres `42P01`. Supabase/PostgREST récent renvoie `PGRST205` quand la
 * table est absente du schema cache : `order_notifications` était donc
 * considérée présente, la file de reprise des notifications WhatsApp restait
 * inactive, et le worker journalisait une erreur toutes les 30 s.
 *
 * Faux PostgREST en mémoire : ni base de données ni réseau requis.
 */
process.env.SUPABASE_URL = "https://fake.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-key";

/** Table mockée -> comportement du faux PostgREST. */
const BEHAVIORS = {
  mock_pgrst205: "PGRST205",
  mock_42p01: "42P01",
  mock_42501: "42501",
  mock_network: "network",
};

let calls = 0;

globalThis.fetch = async (input) => {
  calls += 1;
  const url = new URL(String(input));
  const table = url.pathname.replace(/^\/rest\/v1\//, "").split("/")[0];
  const behavior = BEHAVIORS[table];
  if (behavior === "network") throw new TypeError("fetch failed");
  return new Response(JSON.stringify({ code: behavior, message: "mocked" }), {
    status: 404,
    headers: { "Content-Type": "application/json" },
  });
};

const { hasTable } = await import("../src/data/schemaCaps.js");

let pass = 0;
let fail = 0;
const check = (name, ok, detail = "") => {
  if (ok) {
    pass += 1;
    console.log(`  \x1b[32mPASS\x1b[0m ${name}`);
  } else {
    fail += 1;
    console.log(`  \x1b[31mFAIL\x1b[0m ${name} ${detail}`);
  }
};

console.log("\n[1] PGRST205 (Supabase) -> table considérée absente");
check("hasTable = false", (await hasTable("mock_pgrst205")) === false);

console.log("\n[2] 42P01 (Postgres) -> table considérée absente");
check("hasTable = false", (await hasTable("mock_42p01")) === false);

console.log("\n[3] 42501 (droits manquants) -> fonctionnalité maintenue");
check("hasTable = true", (await hasTable("mock_42501")) === true);

console.log("\n[4] Erreur réseau -> fonctionnalité maintenue");
check("hasTable = true", (await hasTable("mock_network")) === true);

console.log("\n[5] Résultat négatif mémorisé sans nouvelle requête");
{
  const before = calls;
  const again = await hasTable("mock_pgrst205");
  check("pas de nouvelle requête sous 60 s", calls === before, `${calls - before} appel(s)`);
  check("toujours false", again === false);
}

console.log(`\n${pass} réussis, ${fail} échoués`);
process.exit(fail ? 1 : 0);
