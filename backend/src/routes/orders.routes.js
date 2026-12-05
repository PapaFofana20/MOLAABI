import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, orderSchema } from "../middleware/validateMiddleware.js";
import { readDb, writeDb } from "../data/store.js";

const router = Router();

router.get("/", authenticateToken, async (_req, res) => {
  const db = await readDb();
  res.json(db.orders);
});

router.get("/:id", authenticateToken, async (req, res) => {
  const db = await readDb();
  const order = db.orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (!order) return res.status(404).json({ error: "Commande introuvable" });
  res.json(order);
});

router.post("/", authenticateToken, validate(orderSchema), async (req, res) => {
  const db = await readDb();
  const order = {
    ...req.body,
    id: req.body.id || `ord_${Date.now()}`,
    orderNumber: req.body.orderNumber || `MOL-${Math.floor(100000 + Math.random() * 900000)}`,
    status: req.body.status || "new",
    createdAt: new Date().toISOString(),
  };
  db.orders.unshift(order);
  await writeDb(db);
  res.status(201).json(order);
});

router.patch("/:id/status", authenticateToken, async (req, res) => {
  const db = await readDb();
  const index = db.orders.findIndex((o) => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Commande introuvable" });
  db.orders[index] = { ...db.orders[index], ...req.body, updatedAt: new Date().toISOString() };
  await writeDb(db);
  res.json(db.orders[index]);
});

export default router;
