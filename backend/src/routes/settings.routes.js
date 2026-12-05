import { Router } from "express";
import { readDb, writeDb } from "../data/store.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { validate, settingsSchema } from "../middleware/validateMiddleware.js";

const router = Router();

router.get("/", authenticateToken, (_req, res) => {
  const db = readDb();
  res.json(db.settings);
});

router.put("/", authenticateToken, validate(settingsSchema), (req, res) => {
  const db = readDb();
  db.settings = { ...db.settings, ...req.body };
  writeDb(db);
  res.json(db.settings);
});

export default router;
