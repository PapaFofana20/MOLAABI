import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../../data/db.json");

const DEFAULT_DATA = {
  products: [],
  orders: [],
  settings: {
    shopName: "MOLAABI",
    tagline: "Parfums & Encens",
    email: "contact@molaabi.com",
    phone: "(+221) 77 592 38 76",
    address: "Showroom - Liberté 6 Extension",
    city: "Dakar, Sénégal",
    deliveryFee: 2500,
    freeDeliveryThreshold: 150000,
  },
};

function ensureDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DATA, null, 2), "utf-8");
  }
}

export function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

export function writeDb(data) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}
