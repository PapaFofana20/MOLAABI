import { Router } from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, settingsSchema } from "../middleware/validateMiddleware.js";
import { readDb, writeDb } from "../data/store.js";

const router = Router();

router.get("/", authenticateToken, async (_req, res) => {
  const db = await readDb();
  res.json(db.settings);
});

router.put("/", authenticateToken, validate(settingsSchema), async (req, res) => {
  const db = await readDb();
  db.settings = { ...db.settings, ...req.body };
  await writeDb(db);
  res.json(db.settings);
});

export default router;
