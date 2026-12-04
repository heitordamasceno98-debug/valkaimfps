import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Dashboard from "@/pages/Dashboard";
import History from "@/pages/History";
import TrainingLog from "@/pages/TrainingLog";
import Settings from "@/pages/Settings";
import AimAnalysis from "@/pages/AimAnalysis";
import Valox from "@/pages/Valox";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="history" element={<History />} />
          <Route path="valox" element={<Valox />} />
          <Route path="training" element={<TrainingLog />} />
          <Route path="analise" element={<AimAnalysis />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
