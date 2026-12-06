import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { authenticateToken, requireAdminRole, requireSuperAdmin } from "./middleware/authMiddleware.js";
import authRoutes from "./routes/auth.routes.js";
import adminUsersRoutes from "./routes/admin-users.routes.js";
import categoriesRoutes from "./routes/categories.routes.js";
import healthRoutes from "./routes/health.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import { adminProductsRoutes, publicProductsRoutes } from "./routes/products.routes.js";
import settingsRoutes from "./routes/settings.routes.js";

const app = express();

// Ne faire confiance à X-Forwarded-For que derrière un proxy configuré explicitement.
app.set("trust proxy", env.trustProxy ? 1 : false);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'", env.corsOrigin],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json({ limit: "256kb" }));

// Routes publiques
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/products", publicProductsRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/settings", settingsRoutes);

// Routes administratives : authentification + contrôle de rôle
app.use("/api/auth/admin", authenticateToken, requireSuperAdmin, adminUsersRoutes);
app.use("/api/products", authenticateToken, requireAdminRole, adminProductsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
