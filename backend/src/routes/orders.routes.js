import { randomBytes } from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { supabase } from "../data/store.js";
import { mapOrder, toOrderItemRow, toOrderRow } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticateToken, requireAdminRole } from "../middleware/authMiddleware.js";
import { isValidOrderId, isUuid } from "../middleware/validateParams.js";
import { validate, orderSchema, orderStatusSchema } from "../middleware/validateMiddleware.js";

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de commandes. Réessayez plus tard." },
});

/** Génère un numéro de commande unique et collision-résistant. */
function generateOrderNumber() {
  // Format: MOL-<base36 timestamp>-<random 8 chars>
  const ts = Date.now().toString(36).toUpperCase();
  const rand = randomBytes(4).toString("hex").toUpperCase(); // 8 hex chars
  return `MOL-${ts}-${rand}`;
}

const ALLOWED_TRANSITIONS = {
  new: ["pending", "confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["shipping", "cancelled"],
  shipping: ["delivered"],
  delivered: [],
  cancelled: ["new"],
};

const effectivePrice = (product) => {
  const price = Number(product.price) || 0;
  const sale = Number(product.sale_price) || 0;
  return sale > 0 && sale < price ? sale : price;
};

/** Création publique d'une commande. Les prix sont toujours recalculés côté serveur. */
router.post("/", orderLimiter, validate(orderSchema), asyncHandler(async (req, res) => {
  const { customer, delivery, paymentMethod, items } = req.body;
  const ids = [...new Set(items.map((it) => it.productId))];

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("*")
    .in("id", ids);
  if (productsError) return res.status(500).json({ error: "Impossible de valider les articles." });

  const byId = new Map((products || []).map((p) => [p.id, p]));
  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product || product.status !== "published") {
      return res.status(400).json({ error: `Article indisponible : ${item.productId}` });
    }
    if (Number(product.stock) < item.quantity) {
      return res.status(409).json({ error: `Stock insuffisant pour ${product.name}` });
    }
    const unitPrice = effectivePrice(product);
    subtotal += unitPrice * item.quantity;
    orderItems.push({
      product_id: product.id,
      name: product.name,
      quantity: item.quantity,
      unit_price: unitPrice,
      image: Array.isArray(product.images) ? product.images[0] || null : null,
    });
  }

  const { data: settings } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
  const threshold = Number(settings?.free_delivery_threshold) || 0;
  const shippingFee = !settings || subtotal >= threshold ? 0 : Number(settings.delivery_fee) || 0;
  const total = subtotal + shippingFee;
  const now = new Date().toISOString();

  const row = toOrderRow({
    orderNumber: generateOrderNumber(),
    customerFirstName: customer.firstName,
    customerLastName: customer.lastName,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    deliveryRegion: delivery.region,
    deliveryCity: delivery.city,
    deliveryAddress: delivery.address,
    deliveryInstructions: delivery.instructions,
    paymentMethod,
    paymentStatus: "pending",
    status: "new",
    subtotal,
    shippingFee,
    total,
    createdAt: now,
    updatedAt: now,
  });

  const { data: order, error: orderError } = await supabase.from("orders").insert(row).select().single();
  if (orderError) return res.status(500).json({ error: "Impossible de créer la commande." });

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(orderItems.map((it) => toOrderItemRow(it, order.id)));
  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return res.status(500).json({ error: "Impossible d'enregistrer les articles." });
  }

  // Décrément atomique du stock via RPC PostgreSQL (évite les race conditions).
  // On passe un tableau d'objets {product_id, quantity} à la fonction batch.
  const stockItems = items.map((it) => ({ product_id: it.productId, quantity: it.quantity }));
  const { data: failedItems, error: stockError } = await supabase.rpc("decrement_multiple_product_stock", {
    p_items: stockItems,
    p_updated_at: now,
  });

  if (stockError) {
    console.error("[Orders] Stock decrement RPC error:", stockError.message);
    // Rollback: supprimer la commande et ses articles
    await supabase.from("order_items").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    return res.status(500).json({ error: "Erreur lors de la mise à jour du stock." });
  }

  // failedItems est un tableau JSONB des produits qui ont échoué (stock insuffisant)
  if (failedItems && failedItems.length > 0) {
    const failed = failedItems[0];
    const product = byId.get(failed.product_id);
    const name = product?.name || failed.product_id;
    // Rollback
    await supabase.from("order_items").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    return res.status(409).json({ error: `Stock insuffisant pour ${name}` });
  }

  return res.status(201).json(mapOrder(order, orderItems));
}));

/** Liste des commandes (administration). */
router.get(
  "/",
  authenticateToken,
  requireAdminRole,
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    if (error) return res.status(500).json({ error: "Impossible de charger les commandes." });
    res.json(
      (data || []).map((row) => mapOrder(row, row.order_items || [])),
    );
  }),
);

/** Détail d'une commande (administration). */
router.get(
  "/:id",
  authenticateToken,
  requireAdminRole,
  asyncHandler(async (req, res) => {
    if (!isValidOrderId(req.params.id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(req.params.id) ? "id" : "order_number";
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq(column, req.params.id)
      .limit(1)
      .maybeSingle();
    if (error || !data) return res.status(404).json({ error: "Commande introuvable" });
    res.json(mapOrder(data, data.order_items || []));
  }),
);

/** Mise à jour du statut (administration) — champs strictement limités. */
router.patch(
  "/:id/status",
  authenticateToken,
  requireAdminRole,
  validate(orderStatusSchema),
  asyncHandler(async (req, res) => {
    if (!isValidOrderId(req.params.id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(req.params.id) ? "id" : "order_number";
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .eq(column, req.params.id)
      .limit(1)
      .maybeSingle();
    if (fetchError || !order) return res.status(404).json({ error: "Commande introuvable" });

    const patch = { updated_at: new Date().toISOString() };

    if (req.body.status !== undefined && req.body.status !== order.status) {
      if (!ALLOWED_TRANSITIONS[order.status]?.includes(req.body.status)) {
        return res.status(400).json({ error: "Transition de statut non autorisée" });
      }
      patch.status = req.body.status;

      const { data: items } = await supabase.from("order_items").select("*").eq("order_id", order.id);
      const orderItems = items || [];

      if (req.body.status === "cancelled" && order.status !== "cancelled") {
        // Restaurer le stock via RPC atomique pour chaque article
        for (const item of orderItems) {
          const { error: stockError } = await supabase.rpc("restore_product_stock", {
            p_product_id: item.product_id,
            p_quantity: item.quantity,
            p_updated_at: patch.updated_at,
          });
          if (stockError) {
            console.error("[Orders] Failed to restore stock for cancelled order:", stockError.message);
            return res.status(500).json({ error: "Erreur lors de la restauration du stock." });
          }
        }
      } else if (order.status === "cancelled" && req.body.status !== "cancelled") {
        // Réactiver : remettre le stock à la quantité commandée (annule la restauration précédente)
        for (const item of orderItems) {
          const { error: stockError } = await supabase.rpc("set_product_stock", {
            p_product_id: item.product_id,
            p_quantity: item.quantity,
            p_updated_at: patch.updated_at,
          });
          if (stockError) {
            console.error("[Orders] Failed to set stock for reactivated order:", stockError.message);
            return res.status(409).json({ error: "Impossible de réactiver la commande (stock)" });
          }
        }
      }
    }

    if (req.body.paymentStatus !== undefined && req.body.paymentStatus !== order.payment_status) {
      if (
        req.body.paymentStatus === "paid" &&
        order.payment_method !== "cash_on_delivery"
      ) {
        return res.status(403).json({ error: "Le règlement doit être confirmé par le prestataire de paiement" });
      }
      patch.payment_status = req.body.paymentStatus;
    }

    const { data: updated, error: updateError } = await supabase
      .from("orders")
      .update(patch)
      .eq("id", order.id)
      .select()
      .single();
    if (updateError || !updated) return res.status(500).json({ error: "Impossible de mettre à jour la commande." });

    const { data: freshItems } = await supabase.from("order_items").select("*").eq("order_id", order.id);
    res.json(mapOrder(updated, freshItems || []));
  }),
);

export default router;
