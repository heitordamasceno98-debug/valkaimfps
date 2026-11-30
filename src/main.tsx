import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { iniciarStore } from "@/data/store";
import "./index.css";

// Carrega os dados do navegador antes de desenhar as telas.
iniciarStore().finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
