/**
 * Vérification comportementale des correctifs d'audit MOLAABI.
 *
 * Monte un faux PostgREST en mémoire (injecté via globalThis.fetch) puis
 * exerce les VRAIS handlers Express :
 *  - idempotence de POST /api/orders (double-clic / rejeu)
 *  - verrou optimiste de PATCH /api/orders/:id/status (annulation concurrente)
 *  - suppression d'une commande DELETE /api/orders/:id (stock restitué)
 *  - garde-fou du dernier administrateur
 *
 * Ce script ne touche PAS la base de production.
 */
import http from "node:http";
import { randomUUID } from "node:crypto";

process.env.JWT_SECRET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN"; // 52 uniques
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.SUPABASE_URL = "https://fake.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-service-role-key";

/* ------------------------------------------------------------------ */
/* Faux PostgREST : juste assez de SQL-builder pour les routes touchées  */
/* ------------------------------------------------------------------ */

const db = {
  products: [],
  orders: [],
  order_items: [],
  settings: [],
  idempotency_keys: [],
  admin_users: [],
  revoked_tokens: [],
};

let failNext = null; // injection d'erreur ciblée
const orderUpdates = []; // espion : filtres de chaque UPDATE sur la table orders

function matches(row, filters) {
  return filters.every((f) => {
    const v = row[f.col];
    switch (f.op) {
      case "eq": return String(v) === String(f.val);
      case "in": return f.val.map(String).includes(String(v));
      case "lte": return v != null && String(v) <= String(f.val);
      default: return true;
    }
  });
}

class Query {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.mode = "select";
    this.payload = null;
    this.limitN = null;
    this.rangeN = null;
    this.singleMode = null;
    this.countMode = false;
    this.columns = "*";
  }
  select(columns) { if (this.mode === "select") this.columns = columns ?? "*"; return this; }
  insert(payload) { this.mode = "insert"; this.payload = payload; return this; }
  update(payload) { this.mode = "update"; this.payload = payload; return this; }
  delete() { this.mode = "delete"; return this; }
  eq(col, val) { this.filters.push({ col, op: "eq", val }); return this; }
  in(col, val) { this.filters.push({ col, op: "in", val }); return this; }
  lte(col, val) { this.filters.push({ col, op: "lte", val }); return this; }
  order() { return this; }
  limit(n) { this.limitN = n; return this; }
  range(from, to) { this.rangeN = [from, to]; return this; }
  maybeSingle() { this.singleMode = "maybe"; return this; }
  single() { this.singleMode = "single"; return this; }
  then(resolve, reject) { return this.exec().then(resolve, reject); }

  async exec() {
    if (failNext && failNext.table === this.table && failNext.mode === this.mode) {
      const err = failNext.error;
      failNext = null;
      return { data: null, error: err, count: null };
    }
    const rows = db[this.table];
    if (!rows) return { data: null, error: { code: "42P01", message: `relation "${this.table}" does not exist` } };

    if (this.mode === "insert") {
      const list = Array.isArray(this.payload) ? this.payload : [this.payload];
      const out = [];
      for (const item of list) {
        if (this.table === "idempotency_keys" && rows.some((r) => r.key === item.key)) {
          return { data: null, error: { code: "23505", message: "duplicate key value violates unique constraint" } };
        }
        const row = { id: item.id ?? randomUUID(), created_at: new Date().toISOString(), ...item };
        rows.push(row);
        out.push(row);
      }
      const data = this.singleMode ? out[0] ?? null : out;
      return { data, error: null, count: null };
    }

    if (this.mode === "update") {
      // Émule le comportement atomique de Postgres : filtre ET écriture en une passe.
      if (this.table === "orders") orderUpdates.push({ filters: [...this.filters], payload: this.payload });
      const targets = rows.filter((r) => matches(r, this.filters));
      for (const r of targets) Object.assign(r, this.payload);
      const data = this.singleMode ? targets[0] ?? null : targets;
      return { data, error: null, count: targets.length };
    }

    if (this.mode === "delete") {
      const keep = [];
      const removed = [];
      for (const r of rows) {
        if (matches(r, this.filters)) removed.push(r); else keep.push(r);
      }
      db[this.table] = keep;
      return { data: removed, error: null, count: removed.length };
    }

    // select
    let found = rows.filter((r) => matches(r, this.filters));
    if (this.rangeN) found = found.slice(this.rangeN[0], this.rangeN[1] + 1);
    if (this.limitN != null) found = found.slice(0, this.limitN);
    const data = this.singleMode ? found[0] ?? null : found;
    return { data, error: null, count: found.length };
  }
}

const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (!u.startsWith("https://fake.supabase.co")) return originalFetch(url, init);

  const parsed = new URL(u);
  const path = parsed.pathname.replace(/^\/rest\/v1\//, "");
  const method = (init.method || "GET").toUpperCase();
  const table = path.split("/")[0];

  // RPC
  if (table === "rpc" || path.startsWith("rpc/")) {
    const fn = path.split("/").filter(Boolean).pop();
    const body = init.body ? JSON.parse(init.body) : {};
    if (fn === "decrement_multiple_product_stock") {
      for (const it of body.p_items || []) {
        const p = db.products.find((x) => x.id === it.product_id);
        if (!p) return respond({ message: `Product not found: ${it.product_id}` }, 400);
        if (Number(p.stock) < it.quantity) {
          return respond({ message: `Insufficient stock for product ${it.product_id}` }, 400);
        }
      }
      for (const it of body.p_items || []) {
        const p = db.products.find((x) => x.id === it.product_id);
        p.stock = Number(p.stock) - it.quantity;
      }
      return respond([], 200);
    }
    if (fn === "restore_product_stock") {
      const p = db.products.find((x) => x.id === body.p_product_id);
      if (!p) return respond({ message: "not found" }, 400);
      p.stock = Number(p.stock) + body.p_quantity;
      return respond(null, 204);
    }
    if (fn === "decrement_product_stock") {
      const p = db.products.find((x) => x.id === body.p_product_id);
      if (!p) return respond({ message: "not found" }, 400);
      if (Number(p.stock) < body.p_quantity) return respond(false, 200);
      p.stock = Number(p.stock) - body.p_quantity;
      return respond(true, 200);
    }
    if (fn === "is_token_revoked") return respond(false, 200);
    return respond(null, 204);
  }

  const q = new Query(table);
  const select = parsed.searchParams.get("select");
  q.columns = select || "*";
  for (const [k, v] of parsed.searchParams) {
    if (k === "select") continue;
    if (v.startsWith("eq.")) q.eq(k, v.slice(3));
    if (v.startsWith("in.(")) q.in(k, v.slice(4, -1).split(",").map((s) => s.replace(/^"|"$/g, "")));
    if (v.startsWith("lte.")) q.lte(k, v.slice(4));
    if (k === "limit") q.limit(Number(v));
  }
  if (method === "POST") q.insert(JSON.parse(init.body));
  if (method === "PATCH") q.update(JSON.parse(init.body));
  if (method === "DELETE") q.delete();
  const headers = headerMap(init.headers);
  const prefer = headers.prefer || "";
  if (prefer.includes("return=representation")) q.select();
  if (prefer.includes("return=minimal")) q.singleMode = null;

  // supabase-js exprime .single() via l'en-tete Accept, pas via un parametre de
  // requete : sans cela la reponse reste un tableau et order.id est undefined.
  if ((headers.accept || "").includes("vnd.pgrst.object+json")) q.singleMode = "single";

  const result = await q.exec();
  if (result.error) return respond(result.error, 400);
  return respond(result.data, method === "POST" ? 201 : 200);
};

/** Normalise les en-tetes (objet, Headers, ou tableau d'entrees) en minuscules. */
function headerMap(raw) {
  if (!raw) return {};
  if (raw instanceof Headers) return Object.fromEntries([...raw.entries()]);
  if (Array.isArray(raw)) return Object.fromEntries(raw.map(([k, v]) => [String(k).toLowerCase(), v]));
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k.toLowerCase(), v]));
}

function respond(body, status) {
  // Les statuts 204/205/304 interdisent un corps (undici lève sinon).
  if (status === 204 || body === null) return new Response(null, { status: status === 200 ? 204 : status });
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/* ------------------------------------------------------------------ */
/* Harnais : serveur HTTP réel sur un port éphémère                     */
/* ------------------------------------------------------------------ */

const { default: app } = await import("../src/app.js");
const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

let passed = 0;
let failed = 0;
function check(name, condition, detail = "") {
  if (condition) { passed++; console.log(`  \x1b[32mPASS\x1b[0m ${name}`); }
  else { failed++; console.log(`  \x1b[31mFAIL\x1b[0m ${name} ${detail}`); }
}

async function jsonRes(res) {
  const text = await res.text();
  try { return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers }; }
  catch { return { status: res.status, body: text, headers: res.headers }; }
}

/* ---------------------------- Données de test ---------------------------- */

const CATEGORY_ID = randomUUID();
const PRODUCT_ID = randomUUID();
db.products.push({
  id: PRODUCT_ID, name: "Oud Royal", slug: "oud-royal", price: 25000, sale_price: null,
  stock: 5, status: "published", category_id: CATEGORY_ID, images: ["https://x/1.jpg"], sku: "SKU-1",
});
db.settings.push({ id: 1, delivery_fee: 0, free_delivery_threshold: 0, payment_methods: { wave: true } });

const orderPayload = {
  customer: { firstName: "Awa", lastName: "Diop", phone: "+221771234567" },
  // « zone-1 » = zone de livraison valide (1 000 FCFA). Le backend refuse
  // désormais toute zone inconnue et recalcule le frais lui-même.
  delivery: { region: "zone-1", city: "Dakar", address: "Rue 10, Plateau" },
  paymentMethod: "wave",
  items: [{ productId: PRODUCT_ID, quantity: 2 }],
};

/* ------------------------------ Test 1 ------------------------------ */
console.log("\n[1] Idempotence de POST /api/orders");
{
  const key = "test-idempotency-0001"; // >= 8 chars
  const r1 = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(orderPayload),
  }));
  const stockAfterFirst = db.products[0].stock;
  check("première commande créée (201)", r1.status === 201, `status=${r1.status} ${JSON.stringify(r1.body)}`);
  check("stock décrémenté une fois (5 -> 3)", stockAfterFirst === 3, `stock=${stockAfterFirst}`);

  const r2 = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(orderPayload),
  }));
  check("rejeu renvoie la même commande (201)", r2.status === 201, `status=${r2.status}`);
  check("rejeu = même numéro de commande", r2.body?.number === r1.body?.number, `${r1.body?.number} vs ${r2.body?.number}`);
  check("stock NON décrémenté deux fois", db.products[0].stock === 3, `stock=${db.products[0].stock}`);
  check("en-tête Idempotent-Replayed présent", r2.headers.get("idempotent-replayed") === "true", String(r2.headers.get("idempotent-replayed")));
  check("une seule commande en base", db.orders.length === 1, `orders=${db.orders.length}`);

  // La clé seule ne doit pas suffire : un contenu différent ne rejoue pas la
  // commande mise en cache (sinon un client verrait la commande d'un autre).
  const r3 = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ ...orderPayload, items: [{ productId: PRODUCT_ID, quantity: 1 }] }),
  }));
  check("même clé + corps différent -> 409", r3.status === 409, `status=${r3.status}`);
  check("aucune commande supplémentaire", db.orders.length === 1, `orders=${db.orders.length}`);
  check("stock inchangé par le rejeu refusé", db.products[0].stock === 3, `stock=${db.products[0].stock}`);
}

/* ------------------------------ Test 2 ------------------------------ */
console.log("\n[2] Clé différente = commande distincte");
{
  const r = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": "test-idempotency-0002" },
    body: JSON.stringify(orderPayload),
  }));
  check("seconde commande créée", r.status === 201, `status=${r.status}`);
  check("stock décrémenté (3 -> 1)", db.products[0].stock === 1, `stock=${db.products[0].stock}`);
  check("deux commandes en base", db.orders.length === 2, `orders=${db.orders.length}`);
}

/* ------------------------------ Test 3 ------------------------------ */
console.log("\n[3] Échec de stock insuffisant libère la clé");
{
  const key = "test-idempotency-0003";
  db.products[0].stock = 1;
  const payload = { ...orderPayload, items: [{ productId: PRODUCT_ID, quantity: 5 }] };
  const r1 = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify(payload),
  }));
  check("stock insuffisant -> 409", r1.status === 409, `status=${r1.status}`);
  check("clé libérée après échec", !db.idempotency_keys.some((k) => k.key === key), "clé encore réservée");

  db.products[0].stock = 10;
  const r2 = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ ...orderPayload, items: [{ productId: PRODUCT_ID, quantity: 1 }] }),
  }));
  check("le même rejeu réussit après correction", r2.status === 201, `status=${r2.status} ${JSON.stringify(r2.body)}`);
}

/* ------------------------------ Test 4 ------------------------------ */
console.log("\n[4] Verrou optimiste sur PATCH /api/orders/:id/status");
{
  const { issueTokenPair } = await import("../src/security/jwt.js");
  const admin = db.admin_users.push({
    id: randomUUID(), email: "admin@molaabi.com", password_hash: "x", name: "Admin", role: "admin",
  }) && db.admin_users[db.admin_users.length - 1];
  const { token } = issueTokenPair({ email: admin.email, role: "admin", adminId: admin.id });

  // Commande neuve avec du stock déjà consommé
  db.products[0].stock = 100;
  const created = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": "test-lock-0001" },
    body: JSON.stringify({
      ...orderPayload,
      customer: { firstName: "Moussa", lastName: "Ba", phone: "+221770000000" },
      items: [{ productId: PRODUCT_ID, quantity: 4 }],
    }),
  }));
  check("commande de test créée", created.status === 201, `status=${created.status}`);
  const orderId = created.body.id;
  const stockBeforeCancel = db.products[0].stock;

  const patch = (auth) => fetch(`${base}/api/orders/${orderId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` },
    body: JSON.stringify({ status: "cancelled" }),
  });

  // Deux annulations concurrentes. Selon l'entrelacement, la seconde voit soit
  // l'ancien statut (le garde la fait échouer en 409) soit déjà "cancelled"
  // (no-op légitime en 200). L'invariant réel est : aucun 5xx et une seule
  // restauration de stock.
  const [a, b] = await Promise.all([jsonRes(await patch(token)), jsonRes(await patch(token))]);
  check("aucune annulation concurrente ne produit de 5xx",
    a.status < 500 && b.status < 500,
    `reçus ${a.status} et ${b.status}`);
  check("la seconde requête est soit un no-op, soit un conflit",
    [a.status, b.status].filter((s) => s === 200).length >= 1 &&
      [a.status, b.status].every((s) => s === 200 || s === 409),
    `reçus ${a.status} et ${b.status}`);

  check("stock restauré EXACTEMENT une fois",
    db.products[0].stock === stockBeforeCancel + 4,
    `attendu ${stockBeforeCancel + 4}, obtenu ${db.products[0].stock}`);

  // Le garde doit réellement figurer dans le WHERE de l'UPDATE (et non n'être
  // qu'une vérification côté application avant l'écriture).
  const guarded = orderUpdates.find((u) => u.filters.some((f) => f.col === "status"));
  check("l'UPDATE porte bien un garde .eq('status', …)", Boolean(guarded),
    JSON.stringify(orderUpdates.map((u) => u.filters)));

  const cancelled = db.orders.find((o) => o.id === orderId);
  check("statut final = cancelled", cancelled.status === "cancelled", cancelled.status);
}

/* ------------------------------ Test 5 ------------------------------ */
console.log("\n[5] Garde-fou du dernier administrateur");
{
  const { issueTokenPair } = await import("../src/security/jwt.js");
  // Le .env local définit ADMIN_PASSWORD_HASH : on le neutralise pour simuler
  // une instance sans compte de secours (cas où le garde-fou doit s'appliquer).
  const { env } = await import("../src/config/env.js");
  env.adminPasswordHash = null;
  const lastAdmin = db.admin_users[0];
  const { token } = issueTokenPair({ email: "second@molaabi.com", role: "admin", adminId: randomUUID() });

  const res = await jsonRes(await fetch(`${base}/api/auth/admin/${lastAdmin.id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }));
  check("suppression du dernier admin refusée (409)", res.status === 409,
    `status=${res.status} ${JSON.stringify(res.body)}`);
  check("le compte existe toujours", db.admin_users.length === 1, `admin_users=${db.admin_users.length}`);
}

/* ------------------------------ Test 6 ------------------------------ */
console.log("\n[6] Validation des entrées");
{
  const bad = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...orderPayload,
      items: [{ productId: "pas-un-uuid", quantity: 1 }],
    }),
  }));
  check("productId non-UUID -> 400 (plus de 500)", bad.status === 400, `status=${bad.status}`);
}

/* ------------------------------ Test 7 ------------------------------ */
console.log("\n[7] Suppression d'une commande (DELETE /api/orders/:id)");
{
  const { issueTokenPair } = await import("../src/security/jwt.js");
  const admin = db.admin_users[0];
  const { token } = issueTokenPair({ email: admin.email, role: "admin", adminId: admin.id });

  db.products[0].stock = 50;
  const created = await jsonRes(await fetch(`${base}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": "test-delete-0001" },
    body: JSON.stringify({ ...orderPayload, items: [{ productId: PRODUCT_ID, quantity: 3 }] }),
  }));
  check("commande à supprimer créée", created.status === 201, `status=${created.status}`);
  const orderId = created.body.id;

  const anonymous = await fetch(`${base}/api/orders/${orderId}`, { method: "DELETE" });
  check("suppression refusée sans jeton (401)", anonymous.status === 401, `status=${anonymous.status}`);

  const del = await jsonRes(await fetch(`${base}/api/orders/${orderId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }));
  check("suppression réussie (204)", del.status === 204, `status=${del.status}`);
  check("commande retirée de la base", !db.orders.some((o) => o.id === orderId), `orders=${db.orders.length}`);
  check("articles retirés", !db.order_items.some((i) => i.order_id === orderId), `items=${db.order_items.length}`);
  check("stock restitué", db.products[0].stock === 50, `attendu 50, obtenu ${db.products[0].stock}`);

  const again = await jsonRes(await fetch(`${base}/api/orders/${orderId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  }));
  check("seconde suppression -> 404", again.status === 404, `status=${again.status}`);
}

/* ------------------------------ Résumé ------------------------------ */
console.log(`\n${passed} réussis, ${failed} échoués`);
server.close();
process.exit(failed ? 1 : 0);
