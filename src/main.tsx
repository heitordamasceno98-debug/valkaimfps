import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { iniciarStore } from "@/data/store";
import { ligarSincronizacaoAutomatica } from "@/data/autosync";
import { ligarNuvemAutomatica } from "@/data/nuvem";
import { iniciarTema } from "@/lib/tema";
import { iniciarInstalacao } from "@/lib/instalar";
import { ligarLembretes } from "@/data/notificacoes";
import "./index.css";

iniciarTema();
iniciarInstalacao();

// Carrega os dados do navegador antes de desenhar as telas.
iniciarStore().finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  // Lê de novo as pastas do KovaaK's, Aim Lab e Aimbeast, se o navegador já liberou.
  ligarSincronizacaoAutomatica();
  // Junta com a cópia da nuvem, se a sincronização entre aparelhos estiver ligada.
  ligarNuvemAutomatica();
  // Lembretes configurados em Ajustes > Notificações (saem com o site ou o app aberto).
  ligarLembretes();
});
