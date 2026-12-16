import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Dashboard from "@/pages/Dashboard";
import History from "@/pages/History";
import Settings from "@/pages/Settings";
import Valox from "@/pages/Valox";
import MatchErrors from "@/pages/MatchErrors";
import { importarResultadoValoxAutomatico } from "@/data/valox";

function ValoxExtensionBridge() {
  useEffect(() => {
    const receberResultado = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const message = event.data as {
        source?: string;
        type?: string;
        captureId?: string;
        payload?: unknown;
      };
      if (message?.source !== "valkaim-valox-extension" || message.type !== "IMPORT_VALOX_RESULT") return;

      const result = importarResultadoValoxAutomatico(message.payload);
      window.postMessage({
        source: "valkaim-app",
        type: "VALOX_RESULT_ACK",
        captureId: String(message.captureId || ""),
        status: result.status,
        message: result.message,
      }, window.location.origin);
    };

    window.addEventListener("message", receberResultado);
    // O content script da extensão espera este sinal antes de enviar a fila pendente.
    window.postMessage({
      source: "valkaim-app",
      type: "VALOX_BRIDGE_READY",
    }, window.location.origin);

    return () => window.removeEventListener("message", receberResultado);
  }, []);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ValoxExtensionBridge />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="history" element={<History />} />
          <Route path="valox" element={<Valox />} />
          <Route path="errors" element={<MatchErrors />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
