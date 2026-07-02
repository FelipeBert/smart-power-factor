import React, { useState, useEffect } from "react";
import { C } from "./styles/constants";
import AuthScreen from "./pages/AuthScreen";
import DeviceSelectScreen from "./pages/DeviceSelectScreen";
import Shell from "./components/Shell";
import DashboardView from "./pages/DashboardView";
import HistoricoView from "./pages/HistoricoView";
import AlertasView from "./pages/AlertasView";

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [device, setDevice] = useState(null);
  const [view, setView] = useState("dashboard");

  // Sincronização básica de rota por Hash
  useEffect(() => {
    if (!device) return;
    window.location.hash = `#/${view}`;
  }, [view, device]);

  useEffect(() => {
    const onHashChange = () => {
      const key = window.location.hash.replace("#/", "");
      setView(key);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleLogoutDevice = () => {
    setDevice(null);
    setView("dashboard");
    window.location.hash = "";
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; background-color: ${C.bg}; color: ${C.text}; }
      `}</style>

      {!authed ? (
        <AuthScreen onLogin={() => setAuthed(true)} />
      ) : !device ? (
        <DeviceSelectScreen onConnect={setDevice} />
      ) : (
        <Shell device={device} view={view} setView={setView} onLogout={handleLogoutDevice}>
          {view === "dashboard" && <DashboardView device={device} />}
          {view === "historico" && <HistoricoView device={device} />}
          {view === "alertas" && <AlertasView device={device} />}
        </Shell>
      )}
    </>
  );
}