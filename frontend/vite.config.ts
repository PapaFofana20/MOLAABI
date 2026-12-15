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
// Ces en-têtes s'appliquent au serveur de développement et à `vite preview` ;
// en production, c'est `public/_headers` qui les fournit.
const securityHeaders = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

// https://vite.dev/config/
export default defineConfig({
  // `vite-plugin-singlefile` force `base: "./"` par défaut (pour que le fichier
  // unique soit ouvrable n'importe où). Sur une application à routage côté
  // client, c'est piégeux : une URL relative comme `./fonts/jost.woff2` est
  // résolue par rapport à la route courante. Depuis `/admin/login`, le
  // navigateur demandait `/admin/fonts/jost.woff2` (404), d'où des icônes
  // affichées en toutes lettres et des polices de repli jusqu'au rafraîchissement
  // (depuis `/admin`, `./fonts` retombait par hasard sur `/fonts`).
  // Le site étant servi à la racine du domaine (voir `public/_redirects`),
  // on rétablit une base absolue : les assets restent valides sur TOUTES les routes.
  plugins: [react(), tailwindcss(), viteSingleFile({ overrideConfig: { base: "/" } })],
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
