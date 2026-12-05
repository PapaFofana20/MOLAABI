import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

/**
 * L'application utilise un HashRouter (déploiement statique).
 * Une URL profonde tapée sans dièse (/admin/login) doit être convertie
 * en /#/admin/login, sinon le routeur affiche l'accueil.
 */
const initialLocation = window.location;
const cleanPath = initialLocation.pathname.replace(/\/index\.html$/, "");
if (
  !initialLocation.hash &&
  initialLocation.protocol !== "file:" &&
  cleanPath !== "" &&
  cleanPath !== "/"
) {
  initialLocation.replace(
    `${initialLocation.origin}/#${cleanPath}${initialLocation.search}`,
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
