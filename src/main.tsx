import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { initPendingOrdersQueue } from "@/utils/pendingOrdersQueue";

// Let the browser restore scroll position on history navigation (back/forward).
// "auto" is the default but we set it explicitly so future code can't silently
// switch it to "manual" and break the back-button scroll position.
if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
  window.history.scrollRestoration = "auto";
}

// Rejoue les commandes restées en attente suite à une erreur réseau précédente.
initPendingOrdersQueue();

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
