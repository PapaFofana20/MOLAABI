import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requises");
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Lit toutes les données depuis Supabase et les retourne sous le même format
 * que l'ancien fichier JSON local, pour conserver la compatibilité avec les routes.
 */
export async function readDb() {
  const [productsRes, ordersRes, settingsRes, adminUsersRes] = await Promise.all([
    supabase.from("products").select("*").order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false }),
    supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("admin_users").select("*"),
  ]);

  return {
    products: productsRes.data || [],
    orders: ordersRes.data || [],
    settings: settingsRes.data || null,
    adminUsers: adminUsersRes.data || [],
  };
}

/**
 * Écrit les données dans Supabase (upsert par table).
 * Garde la même interface que l'ancien writeDb(data).
 */
export async function writeDb(data) {
  // Settings (singleton id = 1)
  if (data.settings) {
    await supabase.from("settings").upsert(data.settings);
  }

  // Produits
  if (data.products) {
    for (const product of data.products) {
      await supabase.from("products").upsert(product);
    }
  }

  // Commandes avec leurs articles
  if (data.orders) {
    for (const order of data.orders) {
      const { order_items: items, ...orderData } = order;
      const { data: insertedOrder, error } = await supabase
        .from("orders")
        .upsert(orderData)
        .select()
        .single();

      if (insertedOrder && items) {
        // Supprime les anciens articles et réinsère
        await supabase.from("order_items").delete().eq("order_id", insertedOrder.id);
        const itemsWithOrderId = items.map((it) => ({ ...it, order_id: insertedOrder.id }));
        await supabase.from("order_items").insert(itemsWithOrderId);
      }
    }
  }

  return data;
}

export { supabase };
