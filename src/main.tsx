import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/young-serif/latin-400.css";
import "@fontsource/young-serif/latin-ext-400.css";
import { App } from "./App";
import { wakeApi } from "./services/api";

wakeApi();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
