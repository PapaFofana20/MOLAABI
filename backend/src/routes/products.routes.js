import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, productSchema } from "../middleware/validateMiddleware.js";
import { readDb, writeDb } from "../data/store.js";

const router = Router();

router.get("/", authenticateToken, async (_req, res) => {
  const db = await readDb();
  res.json(db.products);
});

router.get("/:id", authenticateToken, async (req, res) => {
  const db = await readDb();
  const product = db.products.find((p) => p.id === req.params.id || p.slug === req.params.id);
  if (!product) return res.status(404).json({ error: "Produit introuvable" });
  res.json(product);
});

router.post("/", authenticateToken, validate(productSchema), async (req, res) => {
  const db = await readDb();
  const product = {
    ...req.body,
    id: req.body.id || `prod_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.products.unshift(product);
  await writeDb(db);
  res.status(201).json(product);
});

router.put("/:id", authenticateToken, validate(productSchema.partial()), async (req, res) => {
  const db = await readDb();
  const index = db.products.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Produit introuvable" });
  db.products[index] = { ...db.products[index], ...req.body, updatedAt: new Date().toISOString() };
  await writeDb(db);
  res.json(db.products[index]);
});

router.delete("/:id", authenticateToken, async (req, res) => {
  const db = await readDb();
  const next = db.products.filter((p) => p.id !== req.params.id);
  if (next.length === db.products.length) return res.status(404).json({ error: "Produit introuvable" });
  db.products = next;
  await writeDb(db);
  res.status(204).end();
});

export default router;
