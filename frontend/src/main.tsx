// Readex Pro carries Arabic and Latin in one family, so both scripts share a voice.
import "@fontsource-variable/readex-pro/wght.css";
// Zain for headlines, in both scripts.
import "@fontsource/zain/latin-700.css";
import "@fontsource/zain/latin-900.css";
import "@fontsource/zain/arabic-700.css";
import "@fontsource/zain/arabic-900.css";
// A monospace for figures, codes and times.
import "@fontsource-variable/geist-mono/wght.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./styles.css";

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register("/help-worker.js").catch(()=>undefined);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
