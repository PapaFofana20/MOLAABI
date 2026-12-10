import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requises");
}

/**
 * Délai maximal d'un appel base de données.
 *
 * Sans borne, une base injoignable laissait la requête HTTP ouverte jusqu'au
 * timeout TCP du système : mesuré ~12 s sur /api/auth/login, pendant lesquelles
 * chaque requête cliente consommait une connexion (audit 2026-12-10).
 */
const DB_TIMEOUT_MS = 8_000;

function timeoutFetch(input, init = {}) {
  return fetch(input, { ...init, signal: init.signal ?? AbortSignal.timeout(DB_TIMEOUT_MS) });
}

// Client serveur : pas de session persistée, pas de rafraîchissement automatique.
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: timeoutFetch },
});
