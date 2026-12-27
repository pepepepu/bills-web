import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/young-serif/latin-400.css";
import "@fontsource/young-serif/latin-ext-400.css";
import { App } from "./App";
import { wakeApi } from "./services/api";

const RELOAD_KEY = "@Bills:reloaded-at";

window.addEventListener("vite:preloadError", () => {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
  if (Date.now() - last < 10_000) return;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  window.location.reload();
});

wakeApi();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
