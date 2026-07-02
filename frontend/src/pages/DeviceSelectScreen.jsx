import React, { useState, useEffect } from "react";
import { Radio, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../styles/constants";
import AmbientBackdrop from "../components/AmbientBackdrop";
import BrandMark from "../components/BrandMark";
import LiveDot from "../components/LiveDot";
import { getDevices } from "../services/api";

export default function DeviceSelectScreen({ onConnect }) {
  const [devices, setDevices] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const data = await getDevices();
      setDevices(data);
    } catch (err) {
      console.error("Erro ao buscar dispositivos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleConnect = () => {
    if (!selected || connecting) return;
    setConnecting(true);
    setTimeout(() => {
      onConnect(selected);
    }, 500);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-4 py-10 relative overflow-hidden" style={{ backgroundColor: C.bg }}>
      <AmbientBackdrop />
      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <BrandMark />
          <p style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-sm mt-2 text-center">
            Correção de fator de potência &amp; monitoramento em tempo real
          </p>
        </div>

        <div className="rounded-2xl p-5 sm:p-6" style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}>
          <div className="flex items-center justify-between mb-1">
            <div style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-sm font-semibold uppercase tracking-wide">
              Selecionar dispositivo
            </div>
            <button onClick={fetchDevices} className="p-1 text-xs" style={{ color: C.teal }}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
          <p style={{ fontFamily: FONT_BODY, color: C.textFaint }} className="text-xs mb-4">
            Escolha o painel EcoPhase que deseja monitorar
          </p>

          <div className="flex flex-col gap-2 mb-5">
            {loading ? (
              <div className="text-center py-6 text-xs" style={{ fontFamily: FONT_BODY, color: C.textFaint }}>
                <Loader2 size={20} className="animate-spin mx-auto mb-2" color={C.green} />
                Buscando painéis na rede...
              </div>
            ) : devices.length === 0 ? (
              <div style={{ fontFamily: FONT_BODY, color: C.textFaint }} className="text-xs text-center py-6">
                Nenhum dispositivo ativo detectado no barramento.
              </div>
            ) : (
              devices.map((d) => {
                const isSelected = selected?.id === d.id;
                const isOffline = d.status === "offline";
                return (
                  <button
                    key={d.id}
                    disabled={isOffline}
                    onClick={() => setSelected(d)}
                    className="w-full rounded-xl px-4 py-3 flex items-center justify-between transition-colors text-left"
                    style={{
                      backgroundColor: isSelected ? C.greenDim : C.surface,
                      border: `1px solid ${isSelected ? C.green : C.border}`,
                      opacity: isOffline ? 0.5 : 1,
                      cursor: isOffline ? "not-allowed" : "pointer"
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {d.status === "online" ? <LiveDot /> : <span className="inline-flex h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: C.textFaint }} />}
                      <div className="min-w-0">
                        <div style={{ fontFamily: FONT_BODY, color: C.text }} className="text-sm font-medium truncate">
                          {d.name}
                        </div>
                        <div style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[11px] truncate">
                          {d.local || "Instalação Geral"} · fw {d.firmware || "v1.0.0"}
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={16} color={isSelected ? C.green : C.textFaint} />
                  </button>
                );
              })
            )}
          </div>

          <button
            onClick={handleConnect}
            disabled={!selected || connecting}
            className="w-full rounded-xl py-3 flex items-center justify-center gap-2 font-semibold transition-opacity"
            style={{
              fontFamily: FONT_DISPLAY,
              backgroundColor: selected ? C.green : C.border,
              color: selected ? "#062617" : C.textFaint,
              cursor: selected && !connecting ? "pointer" : "not-allowed",
            }}
          >
            {connecting ? (
              <><Loader2 size={16} className="animate-spin" /> Conectando ao barramento...</>
            ) : (
              <><Radio size={16} /> Abrir Stream de Dados</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}