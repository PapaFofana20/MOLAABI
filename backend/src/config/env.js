import "dotenv/config";

export const env = {
  port: Number(process.env.PORT) || 4000,
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  adminEmail: process.env.ADMIN_EMAIL || "admin@molaabi.com",
  adminPasswordHash:
    process.env.ADMIN_PASSWORD_HASH ||
    "$2b$10$VIlpQG3Azm1qxfMHbtnl..O6GkPUaZfjDjd4tGYMiokUBihZf0Vom",
  jwtSecret: process.env.JWT_SECRET || "molaabi-jwt-secret-change-in-production",
};
