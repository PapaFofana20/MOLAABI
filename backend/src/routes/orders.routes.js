import { randomInt } from "node:crypto";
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
    orderNumber: `MOL-${Date.now().toString(36).toUpperCase()}-${randomInt(1000, 10000)}`,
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

  // Décrément atomique conditionnel (gte) pour éviter la vente en négatif.
  const decremented = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    const { data: updated, error: stockError } = await supabase
      .from("products")
      .update({ stock: Number(product.stock) - item.quantity, updated_at: now })
      .eq("id", product.id)
      .gte("stock", item.quantity)
      .select("id")
      .maybeSingle();
    if (stockError || !updated) {
      for (const done of decremented) {
        await supabase
          .from("products")
          .update({ stock: Number(done.stock) + done.quantity, updated_at: now })
          .eq("id", done.id);
      }
      await supabase.from("order_items").delete().eq("order_id", order.id);
      await supabase.from("orders").delete().eq("id", order.id);
      return res.status(409).json({ error: `Stock insuffisant pour ${product.name}` });
    }
    decremented.push({ id: product.id, stock: Number(product.stock), quantity: item.quantity });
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
        for (const item of orderItems) {
          const { data: product } = await supabase
            .from("products")
            .select("stock")
            .eq("id", item.product_id)
            .maybeSingle();
          if (product) {
            await supabase
              .from("products")
              .update({ stock: Number(product.stock) + Number(item.quantity), updated_at: patch.updated_at })
              .eq("id", item.product_id);
          }
        }
      } else if (order.status === "cancelled" && req.body.status !== "cancelled") {
        for (const item of orderItems) {
          const { error: stockError } = await supabase
            .from("products")
            .update({ stock: Number(item.quantity), updated_at: patch.updated_at })
            .eq("id", item.product_id);
          if (stockError) return res.status(409).json({ error: "Impossible de réactiver la commande (stock)" });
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
