/**
 * Vérification comportementale de la file de notifications WhatsApp.
 *
 * Monte un faux PostgREST/Supabase en mémoire et un faux CallMeBot, puis
 * exerce le VRAI code de orderNotifications.js :
 *  1. échec du premier envoi  -> replanification avec backoff
 *  2. reprise par le worker   -> succès, statut `sent`
 *  3. épuisement des essais   -> statut `failed`, plus de reprise
 *  4. rejeu de la même commande -> un seul message (contrainte unique)
 *  5. table absente           -> repli sur envoi direct, sans crash
 *
 * Ne touche ni la production ni le réseau.
 */
import { randomUUID } from "node:crypto";

process.env.JWT_SECRET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN";
process.env.SUPABASE_URL = "https://fake.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-key";
process.env.WHATSAPP_ALERT_PHONE = "+221775923876";
process.env.WHATSAPP_ALERT_APIKEY = "fake-apikey";

/* ---------------------- Faux PostgREST en mémoire ---------------------- */

const db = { orders: [], order_items: [], order_notifications: [] };
let tableAvailable = { order_notifications: true };

function headerMap(raw) {
  if (!raw) return {};
  if (raw instanceof Headers) return Object.fromEntries([...raw.entries()]);
  if (Array.isArray(raw)) return Object.fromEntries(raw.map(([k, v]) => [String(k).toLowerCase(), v]));
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k.toLowerCase(), v]));
}

function matches(row, filters) {
  return filters.every((f) => {
    const v = row[f.col];
    switch (f.op) {
      case "eq": return String(v) === String(f.val);
      case "in": return f.val.map(String).includes(String(v));
      case "lte": return v != null && new Date(v) <= new Date(f.val);
      default: return true;
    }
  });
}

class Query {
  constructor(table) {
    this.table = table; this.filters = []; this.mode = "select";
    this.payload = null; this.limitN = null; this.singleMode = null; this.orderBy = null;
  }
  select() { return this; }
  insert(p) { this.mode = "insert"; this.payload = p; return this; }
  update(p) { this.mode = "update"; this.payload = p; return this; }
  delete() { this.mode = "delete"; return this; }
  eq(c, v) { this.filters.push({ col: c, op: "eq", val: v }); return this; }
  in(c, v) { this.filters.push({ col: c, op: "in", val: v }); return this; }
  lte(c, v) { this.filters.push({ col: c, op: "lte", val: v }); return this; }
  order(col) { this.orderBy = col; return this; }
  limit(n) { this.limitN = n; return this; }
  range() { return this; }
  maybeSingle() { this.singleMode = "maybe"; return this; }
  single() { this.singleMode = "single"; return this; }
  then(res, rej) { return this.exec().then(res, rej); }

  async exec() {
    if (this.table === "order_notifications" && !tableAvailable.order_notifications) {
      return { data: null, error: { code: "42P01", message: 'relation "order_notifications" does not exist' } };
    }
    const rows = db[this.table];
    if (!rows) return { data: null, error: { code: "42P01", message: "no table" } };

    if (this.mode === "insert") {
      const item = { id: randomUUID(), created_at: new Date().toISOString(), ...this.payload };
      // Contrainte unique (order_id, channel)
      if (this.table === "order_notifications" &&
          rows.some((r) => r.order_id === item.order_id && r.channel === item.channel)) {
        return { data: null, error: { code: "23505", message: "duplicate key" } };
      }
      rows.push(item);
      return { data: this.singleMode ? item : [item], error: null };
    }
    if (this.mode === "update") {
      const targets = rows.filter((r) => matches(r, this.filters));
      for (const t of targets) Object.assign(t, this.payload);
      return { data: this.singleMode ? targets[0] ?? null : targets, error: null };
    }
    if (this.mode === "delete") {
      db[this.table] = rows.filter((r) => !matches(r, this.filters));
      return { data: null, error: null };
    }
    let found = rows.filter((r) => matches(r, this.filters));
    if (this.orderBy) found = [...found].sort((a, b) => String(a[this.orderBy]).localeCompare(String(b[this.orderBy])));
    if (this.limitN != null) found = found.slice(0, this.limitN);
    return { data: this.singleMode ? found[0] ?? null : found, error: null };
  }
}

const realFetch = globalThis.fetch;
let callmebotCalls = [];
let callmebotBehavior = "fail"; // "fail" | "ok"

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);

  if (u.includes("api.callmebot.com")) {
    callmebotCalls.push({ url: u, at: Date.now() });
    if (callmebotBehavior === "ok") {
      return new Response("Message sent successfully", { status: 200 });
    }
    return new Response("ERROR: quota exceeded", { status: 503 });
  }

  if (u.startsWith("https://fake.supabase.co")) {
    const parsed = new URL(u);
    const path = parsed.pathname.replace(/^\/rest\/v1\//, "");
    const table = path.split("/")[0];
    const method = (init.method || "GET").toUpperCase();

    if (table === "rpc") return new Response(null, { status: 204 });

    const q = new Query(table);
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
    const h = headerMap(init.headers);
    if ((h.accept || "").includes("vnd.pgrst.object+json")) q.singleMode = "single";
    if ((h.prefer || "").includes("return=representation")) q.select();

    const res = await q.exec();
    if (res.error) return new Response(JSON.stringify(res.error), { status: 400, headers: { "Content-Type": "application/json" } });
    return new Response(res.data === null ? "null" : JSON.stringify(res.data), { status: method === "POST" ? 201 : 200, headers: { "Content-Type": "application/json" } });
  }

  return realFetch(url, init);
};

/* ------------------------------ Assertions ------------------------------ */

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok) { pass++; console.log(`  \x1b[32mPASS\x1b[0m ${name}`); }
  else { fail++; console.log(`  \x1b[31mFAIL\x1b[0m ${name} ${detail}`); }
};

const { notifyNewOrder, processPendingNotifications } = await import("../src/services/orderNotifications.js");
const { env } = await import("../src/config/env.js");

const orderId = randomUUID();
const sampleOrder = {
  id: orderId, number: "MOL-TEST-0001",
  customer: { firstName: "Awa", lastName: "Diop", phone: "+221771234567" },
  delivery: { address: "Rue 10", city: "Dakar", region: "Dakar" },
  items: [{ name: "Oud Royal", quantity: 2, unitPrice: 25000 }],
  subtotal: 50000, shippingFee: 0, total: 50000, paymentMethod: "wave",
};
db.orders.push({ ...sampleOrder, order_number: sampleOrder.number, customer_first_name: "Awa", customer_last_name: "Diop", customer_phone: "+221771234567", delivery_address: "Rue 10", delivery_city: "Dakar", delivery_region: "Dakar", payment_method: "wave", status: "new", payment_status: "pending" });
db.order_items.push({ id: randomUUID(), order_id: orderId, product_id: randomUUID(), name: "Oud Royal", quantity: 2, unit_price: 25000, image: null });

/* 0. Sans configuration -> aucune ligne en file, aucun appel réseau */
console.log("\n[0] CallMeBot non configuré -> aucune mise en file");
{
  const saved = { phone: env.whatsappAlertPhone, apikey: env.whatsappAlertApikey };
  env.whatsappAlertPhone = null;
  env.whatsappAlertApikey = null;

  const beforeCalls = callmebotCalls.length;
  const beforeRows = db.order_notifications.length;
  const r = await notifyNewOrder({ ...sampleOrder, id: randomUUID() });

  check("motif = non-configuré", r.reason === "non-configuré", JSON.stringify(r));
  check("aucune ligne créée en file", db.order_notifications.length === beforeRows, `count=${db.order_notifications.length}`);
  check("aucun appel réseau", callmebotCalls.length === beforeCalls, `${callmebotCalls.length - beforeCalls}`);

  env.whatsappAlertPhone = saved.phone;
  env.whatsappAlertApikey = saved.apikey;
}

/* 1. Premier envoi en échec -> replanifié */
console.log("\n[1] Échec du premier envoi -> replanification");
{
  const r = await notifyNewOrder(sampleOrder);
  check("l'appel ne lève pas", typeof r === "object");
  check("résultat non envoyé", r.sent === false, JSON.stringify(r));
  const row = db.order_notifications[0];
  check("une ligne créée", db.order_notifications.length === 1, `count=${db.order_notifications.length}`);
  check("statut = pending", row?.status === "pending", row?.status);
  check("tentatives = 1", row?.attempts === 1, `attempts=${row?.attempts}`);
  const delayMs = new Date(row.next_attempt_at).getTime() - Date.now();
  check("backoff ~1 min planifié", delayMs > 30_000 && delayMs <= 61_000, `${Math.round(delayMs / 1000)}s`);
  check("erreur enregistrée", Boolean(row?.last_error), row?.last_error);
}

/* 2. Pas de reprise avant l'échéance */
console.log("\n[2] Le worker ne reprend pas avant l'échéance");
{
  const before = callmebotCalls.length;
  const r = await processPendingNotifications();
  check("aucune notification traitée", r.processed === 0, `processed=${r.processed}`);
  check("aucun appel réseau supplémentaire", callmebotCalls.length === before, `${callmebotCalls.length - before} appel(s)`);
}

/* 3. Échéance atteinte + fournisseur rétabli -> succès */
console.log("\n[3] Échéance atteinte et fournisseur rétabli -> envoi");
{
  db.order_notifications[0].next_attempt_at = new Date(Date.now() - 1000).toISOString();
  callmebotBehavior = "ok";
  const r = await processPendingNotifications();
  check("une notification traitée", r.processed === 1, `processed=${r.processed}`);
  check("envoi réussi", r.sent === 1, `sent=${r.sent}`);
  const row = db.order_notifications[0];
  check("statut = sent", row.status === "sent", row.status);
  check("date d'envoi renseignée", Boolean(row.sent_at), String(row.sent_at));
  check("erreur effacée", row.last_error === null, String(row.last_error));
}

/* 4. Rejeu de la même commande -> pas de second message */
console.log("\n[4] Rejeu de la même commande -> un seul message");
{
  const before = callmebotCalls.length;
  const r = await notifyNewOrder(sampleOrder);
  check("pas de nouvel envoi", r.sent === false, JSON.stringify(r));
  check("motif = déjà planifiée", r.reason === "déjà planifiée", String(r.reason));
  check("toujours une seule ligne", db.order_notifications.length === 1, `count=${db.order_notifications.length}`);
  check("aucun appel supplémentaire", callmebotCalls.length === before, `${callmebotCalls.length - before}`);
}

/* 5. Épuisement des essais -> failed, plus de reprise */
console.log("\n[5] Épuisement des essais -> abandon");
{
  // Cette commande doit exister : on teste l'épuisement des tentatives,
  // pas l'abandon pour commande introuvable (couvert séparément).
  const orderId2 = randomUUID();
  db.orders.push({
    id: orderId2, order_number: "MOL-TEST-0002", customer_first_name: "Moussa", customer_last_name: "Ba",
    customer_phone: "+221770000000", delivery_address: "Rue 2", delivery_city: "Dakar", delivery_region: "Dakar",
    payment_method: "wave", status: "new", payment_status: "pending", subtotal: 0, shipping_fee: 0, total: 0,
  });
  db.order_items.push({ id: randomUUID(), order_id: orderId2, product_id: randomUUID(), name: "X", quantity: 1, unit_price: 1000, image: null });

  const id2 = randomUUID();
  db.order_notifications.push({
    id: id2, order_id: orderId2, channel: "whatsapp", status: "pending",
    attempts: 5, max_attempts: 6, last_error: "x",
    next_attempt_at: new Date(Date.now() - 1000).toISOString(),
    created_at: new Date().toISOString(),
  });
  callmebotBehavior = "fail";
  const r = await processPendingNotifications();
  const row = db.order_notifications.find((x) => x.id === id2);
  check("traitement effectué", r.processed >= 1, `processed=${r.processed}`);
  check("statut = failed après 6 essais", row.status === "failed", row.status);
  check("tentatives = 6", row.attempts === 6, `attempts=${row.attempts}`);

  // Le worker ne doit plus la reprendre
  const before = callmebotCalls.length;
  await processPendingNotifications();
  check("plus aucune reprise", callmebotCalls.length === before, `${callmebotCalls.length - before} appel(s)`);
}

/* 5b. Commande introuvable -> abandon explicite (ne boucle pas) */
console.log("\n[5b] Commande introuvable -> abandon, pas de boucle infinie");
{
  const ghostId = randomUUID();
  const ghostOrderId = randomUUID(); // absent de db.orders
  db.order_notifications.push({
    id: ghostId, order_id: ghostOrderId, channel: "whatsapp", status: "pending",
    attempts: 0, max_attempts: 6, last_error: null,
    next_attempt_at: new Date(Date.now() - 1000).toISOString(),
    created_at: new Date().toISOString(),
  });
  await processPendingNotifications();
  const row = db.order_notifications.find((x) => x.id === ghostId);
  check("statut = failed", row?.status === "failed", row?.status);
  check("motif = commande introuvable", row?.last_error === "commande introuvable", String(row?.last_error));

  const before = callmebotCalls.length;
  await processPendingNotifications();
  check("aucune boucle : pas de nouvelle tentative", callmebotCalls.length === before, `${callmebotCalls.length - before} appel(s)`);
}

/* 6. Table absente -> repli direct sans crash */
console.log("\n[6] Table absente -> repli sur envoi direct");
{
  tableAvailable.order_notifications = false;
  callmebotBehavior = "ok";
  const r = await notifyNewOrder({ ...sampleOrder, id: randomUUID() });
  check("repli sans exception", typeof r === "object", JSON.stringify(r));
  check("envoi direct tenté", r.sent === true, JSON.stringify(r));
  const wr = await processPendingNotifications();
  check("worker inactif sans table", wr.processed === 0, `processed=${wr.processed}`);
  tableAvailable.order_notifications = true;
}

console.log(`\n${pass} réussis, ${fail} échoués`);
process.exit(fail ? 1 : 0);
