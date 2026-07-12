import React, { useState } from "react";
import { LayoutDashboard, History, Bell, Menu, X, Wifi, WifiOff, LogOut, Zap } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../styles/constants";
import NotificationCenter from "../components/NotificationCenter";

const NAV_ITEMS = [
  { key: "dashboard", label: "Painel", icon: LayoutDashboard },
  { key: "historico", label: "Histórico", icon: History },
  { key: "alertas", label: "Alertas", icon: Bell },
];

export default function Shell({ device, view, setView, onLogout, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen w-full flex flex-col" style={{ backgroundColor: C.bg }}>
      <NotificationCenter deviceId={device.id} />

      {/* top bar */}
      <header
        className="w-full flex items-center justify-between px-4 sm:px-6 py-3 sticky top-0 z-30"
        style={{ backgroundColor: C.bgSoft, borderBottom: `1px solid ${C.border}` }}
      >
        <div className="flex items-center gap-3">
          <button className="sm:hidden" onClick={() => setMobileOpen((v) => !v)}>
            {mobileOpen ? <X size={20} color={C.text} /> : <Menu size={20} color={C.text} />}
          </button>
          <div className="flex items-center gap-2">
            <Zap size={20} color={C.green} strokeWidth={2.4} />
            <span style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-lg font-bold hidden xs:inline">
              Eco<span style={{ color: C.green }}>Phase</span>
            </span>
          </div>

          <nav className="hidden sm:flex items-center gap-1 ml-6">
            {NAV_ITEMS.map((item) => {
              const active = view === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setView(item.key)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                  style={{
                    fontFamily: FONT_BODY,
                    color: active ? C.green : C.textMuted,
                    backgroundColor: active ? C.greenDim : "transparent",
                  }}
                >
                  <item.icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden md:flex items-center gap-2">
            {device.status === "online" ? (
              <Wifi size={15} color={C.green} />
            ) : (
              <WifiOff size={15} color={C.red} />
            )}
            <span style={{ fontFamily: FONT_MONO, color: C.textMuted }} className="text-xs">
              {device.name}
            </span>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg"
            style={{ fontFamily: FONT_BODY, color: C.textMuted, border: `1px solid ${C.border}` }}
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Desconectar</span>
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="sm:hidden flex flex-col px-4 py-2" style={{ backgroundColor: C.bgSoft, borderBottom: `1px solid ${C.border}` }}>
          {NAV_ITEMS.map((item) => {
            const active = view === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  setView(item.key);
                  setMobileOpen(false);
                }}
                className="flex items-center gap-2 px-2 py-2.5 rounded-lg text-sm text-left"
                style={{
                  fontFamily: FONT_BODY,
                  color: active ? C.green : C.textMuted,
                  backgroundColor: active ? C.greenDim : "transparent",
                }}
              >
                <item.icon size={16} />
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}