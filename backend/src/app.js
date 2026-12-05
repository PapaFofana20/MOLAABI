import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { authenticateToken } from "./middleware/authMiddleware.js";
import authRoutes from "./routes/auth.routes.js";
import adminUsersRoutes from "./routes/admin-users.routes.js";
import categoriesRoutes from "./routes/categories.routes.js";
import healthRoutes from "./routes/health.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import productsRoutes from "./routes/products.routes.js";
import settingsRoutes from "./routes/settings.routes.js";

const app = express();

// Headers de sécurité (Helmet)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json());

// Routes publiques
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoriesRoutes);

// Création d'un administrateur secondaire (protégée)
app.use("/api/auth/admin", authenticateToken, adminUsersRoutes);

// Toutes les routes suivantes nécessitent une authentification
app.use("/api/products", authenticateToken, productsRoutes);
app.use("/api/orders", authenticateToken, ordersRoutes);
app.use("/api/settings", authenticateToken, settingsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
