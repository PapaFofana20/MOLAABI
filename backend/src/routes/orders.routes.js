import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, orderSchema } from "../middleware/validateMiddleware.js";
import { supabase } from "../data/store.js";

const router = Router();

/** Liste des commandes. */
router.get("/", authenticateToken, async (_req, res) => {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: "Impossible de charger les commandes." });
  res.json(data || []);
});

/** Détail d'une commande. */
router.get("/:id", authenticateToken, async (req, res) => {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .or(`id.eq.${req.params.id},order_number.eq.${req.params.id}`)
    .single();

  if (error || !data) return res.status(404).json({ error: "Commande introuvable" });
  res.json(data);
});

/** Créer une commande. */
router.post("/", authenticateToken, validate(orderSchema), async (req, res) => {
  const { customer, delivery, paymentMethod, items, ...rest } = req.body;

  const orderNumber = `MOL-${Math.floor(100000 + Math.random() * 900000)}`;

  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      ...rest,
      order_number: orderNumber,
      customer_first_name: customer.firstName,
      customer_last_name: customer.lastName,
      customer_phone: customer.phone,
      customer_email: customer.email || null,
      delivery_region: delivery.region,
      delivery_city: delivery.city,
      delivery_address: delivery.address,
      delivery_instructions: delivery.instructions || null,
      payment_method: paymentMethod,
      subtotal,
      total: subtotal,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: "Impossible de créer la commande." });

  if (items && items.length) {
    const orderItems = items.map((it) => ({
      order_id: order.id,
      product_id: it.productId,
      name: it.name,
      quantity: it.quantity,
      unit_price: it.unitPrice,
      image: it.image || null,
    }));
    await supabase.from("order_items").insert(orderItems);
  }

  res.status(201).json(order);
});

/** Mettre à jour le statut d'une commande. */
router.patch("/:id/status", authenticateToken, async (req, res) => {
  const { data, error } = await supabase
    .from("orders")
    .update({ ...req.body, updated_at: new Date().toISOString() })
    .eq("id", req.params.id)
    .select()
    .single();

  if (error || !data) return res.status(404).json({ error: "Commande introuvable" });
  res.json(data);
});

export default router;
