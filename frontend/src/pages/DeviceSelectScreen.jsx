import React, { useState, useEffect, useMemo } from "react";
import { Radio, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../styles/constants";
import AmbientBackdrop from "../components/AmbientBackdrop";
import BrandMark from "../components/BrandMark";
import LiveDot from "../components/LiveDot";
import useAutoRefresh from "../hooks/useAutoRefresh";
import { getDevices, getLeituras } from "../services/api";

const EXPECTED_DEVICE_NAME = "ESP32-DEV-04";

const DEVICE_POLL_INTERVAL_MS = 5000;
const FRESHNESS_POLL_INTERVAL_MS = 4000;
const OFFLINE_AFTER_MS = 8000;
const WATCHDOG_INTERVAL_MS = 2000;

function parseTimestamp(raw) {
  if (!raw) return NaN;
  const cleaned = String(raw)
    .trim()
    .replace(" ", "T")
    .replace(/\s?([+-]\d{2})(\d{2})$/, "$1:$2");
  return new Date(cleaned).getTime();
}

export default function DeviceSelectScreen({ onConnect }) {
  const [devices, setDevices] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const [liveStatus, setLiveStatus] = useState({});

  const fetchDevices = async ({ silent = false } = {}) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const data = await getDevices();
      setDevices(data);
    } catch (err) {
      console.error("Erro ao buscar dispositivos:", err);
    } finally {
      if (silent) setRefreshing(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  useAutoRefresh(() => fetchDevices({ silent: true }), DEVICE_POLL_INTERVAL_MS);

  const allDevices = useMemo(() => {
    const deviceExistsInDB = devices.some(d => d.name === EXPECTED_DEVICE_NAME);

    if (deviceExistsInDB) {
      return devices;
    }
    return [
      ...devices,
      {
        id: "esp32-dev-mock-placeholder",
        name: EXPECTED_DEVICE_NAME,
        local: "Planta Industrial",
        firmware: "v1.4.2",
        isMock: true,
      },
    ];
  }, [devices]);

  useEffect(() => {
    let cancelled = false;

    async function checkFreshness() {
      const reais = allDevices.filter((d) => !d.isMock);
      for (const d of reais) {
        try {
          const leituras = await getLeituras(d.id);
          if (cancelled || !Array.isArray(leituras) || leituras.length === 0) continue;

          const maisRecente = leituras.reduce((max, item) => {
            const t = parseTimestamp(item.timestamp || item.ts);
            return Number.isNaN(t) ? max : Math.max(max, t);
          }, 0);

          const isFresh = maisRecente && Date.now() - maisRecente < OFFLINE_AFTER_MS;

          if (isFresh) {
            setLiveStatus((prev) => ({
              ...prev,
              [d.id]: { online: true, lastData: Date.now() },
            }));
          }
        } catch (err) {
          console.error("Erro ao checar freshness do device", d.id, err);
        }
      }
    }

    checkFreshness();
    const interval = setInterval(checkFreshness, FRESHNESS_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [allDevices]);

  useEffect(() => {
    const watchdog = setInterval(() => {
      setLiveStatus((prev) => {
        let changed = false;
        const next = { ...prev };
        Object.entries(prev).forEach(([id, s]) => {
          if (s.online && Date.now() - s.lastData > OFFLINE_AFTER_MS) {
            next[id] = { ...s, online: false };
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, WATCHDOG_INTERVAL_MS);
    return () => clearInterval(watchdog);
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
            <button onClick={() => fetchDevices()} className="p-1 text-xs" style={{ color: C.teal }}>
              <RefreshCw size={14} className={loading || refreshing ? "animate-spin" : ""} />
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
            ) : allDevices.length === 0 ? (
              <div style={{ fontFamily: FONT_BODY, color: C.textFaint }} className="text-xs text-center py-6">
                Nenhum dispositivo ativo detectado no barramento.
              </div>
            ) : (
              allDevices.map((d) => {
                const isSelected = selected?.id === d.id;
                const status = liveStatus[d.id];

                const isOnline = !d.isMock && status?.online === true;
                const wasSeenBefore = !d.isMock && !!status;
                const isOffline = !isOnline;

                let dot;
                let subtitle;
                if (d.isMock) {
                  dot = <LiveDot color={C.red} />;
                  subtitle = "Desconectado · aguardando handshake...";
                } else if (isOnline) {
                  dot = <LiveDot />;
                  subtitle = `Conectado · fw ${d.firmware || "v1.0.0"}`;
                } else if (wasSeenBefore) {
                  dot = <LiveDot color={C.red} />;
                  subtitle = "Sinal perdido · sem leituras recentes";
                } else {
                  dot = <span className="inline-flex h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: C.textFaint, transition: "background-color 300ms ease" }} />;
                  subtitle = "Aguardando primeira leitura...";
                }

                return (
                  <button
                    key={d.id}
                    disabled={isOffline}
                    onClick={() => setSelected(d)}
                    className="w-full rounded-xl px-4 py-3 flex items-center justify-between text-left"
                    style={{
                      backgroundColor: isSelected ? C.greenDim : C.surface,
                      border: `1px solid ${isSelected ? C.green : C.border}`,
                      opacity: isOffline ? 0.5 : 1,
                      cursor: isOffline ? "not-allowed" : "pointer",
                      transition: "background-color 300ms ease, border-color 300ms ease, opacity 300ms ease",
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {dot}
                      <div className="min-w-0">
                        <div style={{ fontFamily: FONT_BODY, color: C.text }} className="text-sm font-medium truncate">
                          {d.name}
                        </div>
                        <div style={{ fontFamily: FONT_MONO, color: (d.isMock || wasSeenBefore) && isOffline ? C.red : C.textFaint }} className="text-[11px] truncate">
                          {d.isMock || wasSeenBefore ? subtitle : `${d.local || "Instalação Geral"} · ${subtitle}`}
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