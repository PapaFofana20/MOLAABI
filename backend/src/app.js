import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { authenticateToken, requireAdminRole, requireSuperAdmin } from "./middleware/authMiddleware.js";
import authRoutes from "./routes/auth.routes.js";
import adminUsersRoutes from "./routes/admin-users.routes.js";
import categoriesRoutes from "./routes/categories.routes.js";
import healthRoutes from "./routes/health.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import { adminProductsListRoutes, adminProductsRoutes, publicProductsRoutes } from "./routes/products.routes.js";
import settingsRoutes from "./routes/settings.routes.js";

const app = express();

// Ne faire confiance à X-Forwarded-For que derrière un proxy configuré explicitement.
app.set("trust proxy", env.trustProxy ? 1 : false);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Polices servies par le site (public/fonts) : plus aucun domaine externe.
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'", env.corsOrigin],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json({ limit: "2mb" }));

// Les lectures publiques sont généreuses mais bornées : sans cela, un client
// peut marteler /products et amplifier les requêtes vers Supabase.
// Les écritures (admin) ne sont pas concernées.
const publicReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method !== "GET",
  message: { error: "Trop de requêtes. Réessayez dans un instant." },
});

// Sonde de disponibilité : elle interroge réellement la base à chaque appel.
// Sans plafond, elle servait d'amplificateur de requêtes DB gratuit.
const healthLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de requêtes." },
});

/** Les réponses authentifiées contiennent des données personnelles : aucun cache. */
function noStore(_req, res, next) {
  res.setHeader("Cache-Control", "no-store");
  next();
}

// Routes publiques
app.use("/api/health", healthLimiter, healthRoutes);
app.use("/api/auth", noStore, authRoutes);
app.use("/api/categories", publicReadLimiter, categoriesRoutes);
app.use("/api/products", publicReadLimiter, publicProductsRoutes);
app.use("/api/orders", noStore, ordersRoutes);
app.use("/api/settings", publicReadLimiter, settingsRoutes);

// Routes administratives : authentification + contrôle de rôle
app.use("/api/auth/admin", noStore, authenticateToken, requireSuperAdmin, adminUsersRoutes);
app.use("/api/admin/products", noStore, authenticateToken, requireAdminRole, adminProductsListRoutes);
app.use("/api/products", authenticateToken, requireAdminRole, noStore, adminProductsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
