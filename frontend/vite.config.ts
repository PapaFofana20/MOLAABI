import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// `frame-ancestors` n'est pas pris en charge dans une balise <meta> : il doit
// être servi via un en-tête HTTP (le reste de la CSP reste dans index.html).
const securityHeaders = {
  "Content-Security-Policy": "frame-ancestors 'none'",
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    headers: securityHeaders,
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
  preview: {
    headers: securityHeaders,
  },
});
