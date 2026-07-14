import React, { useState, useEffect, useRef } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, Loader2, Sparkles } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY, FONT_MONO, relTime } from "../styles/constants";
import SeriesToggle from "../components/SeriesToggle";
import LiveDot from "../components/LiveDot";
import useAutoRefresh from "../hooks/useAutoRefresh";
import { getAlertas } from "../services/api";

const SEVERITY = {
  critical: { label: "Crítico", color: C.red, bg: C.redDim, Icon: AlertTriangle },
  warning: { label: "Atenção", color: C.amber, bg: C.amberDim, Icon: AlertCircle },
  info: { label: "Info", color: C.teal, bg: C.tealDim, Icon: Info },
};

const POLL_INTERVAL_MS = 12000;

function humanizeTipo(tipo) {
  if (!tipo) return "Alerta";
  const overrides = { fp: "FP" };
  return tipo
    .split("_")
    .map((w) => overrides[w.toLowerCase()] || w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function AlertasView({ device }) {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const seenIdsRef = useRef(new Set());
  const [newIds, setNewIds] = useState(new Set());

  const fetchAlerts = async ({ silent = false } = {}) => {
    try {
      if (silent) setChecking(true);
      else setLoading(true);

      const data = await getAlertas(device.id);

      if (silent && seenIdsRef.current.size > 0) {
        const freshlyArrived = new Set(
          data.filter((a) => !seenIdsRef.current.has(a.id)).map((a) => a.id)
        );
        setNewIds(freshlyArrived);
      }
      seenIdsRef.current = new Set(data.map((a) => a.id));

      setAlerts(data);
    } catch (err) {
      console.error("Erro ao obter alertas:", err);
    } finally {
      if (silent) setChecking(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    if (device?.id) fetchAlerts();
  }, [device.id]);

  useAutoRefresh(() => {
    if (device?.id) fetchAlerts({ silent: true });
  }, POLL_INTERVAL_MS, [device.id]);

  const filtered = filter === "all" ? alerts : alerts.filter((a) => (a.severity || a.severidade) === filter);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-xl sm:text-2xl font-bold">
            Logs de Eventos / Alertas
          </h1>
          <div className="flex items-center gap-1.5 mt-1">
            <LiveDot color={checking ? C.teal : C.green} />
            <span style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[11px]">
              Monitorando novos eventos a cada {POLL_INTERVAL_MS / 1000}s
            </span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <SeriesToggle label="Todos" active={filter === "all"} onClick={() => setFilter("all")} color={C.text} />
          <SeriesToggle label="Críticos" active={filter === "critical"} onClick={() => setFilter("critical")} color={C.red} />
          <SeriesToggle label="Atenção" active={filter === "warning"} onClick={() => setFilter("warning")} color={C.amber} />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: C.textMuted }}><Loader2 className="animate-spin mx-auto mb-2" />Processando registros...</div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="text-center py-16" style={{ fontFamily: FONT_BODY, color: C.textFaint }}>
              <CheckCircle2 size={28} className="mx-auto mb-2" color={C.textFaint} />
              Nenhuma anomalia de rede registrada.
            </div>
          ) : (
            filtered.map((a) => {
              const cfg = SEVERITY[a.severity || a.severidade] || SEVERITY.info;
              const isNew = newIds.has(a.id);
              return (
                <div
                  key={a.id}
                  className="rounded-xl p-4 flex items-start gap-3"
                  style={{
                    backgroundColor: C.surfaceSolid,
                    border: `1px solid ${isNew ? cfg.color : C.border}`,
                    transition: "border-color 400ms ease",
                  }}
                >
                  <div className="rounded-lg p-2 shrink-0" style={{ backgroundColor: cfg.bg }}><cfg.Icon size={16} color={cfg.color} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span style={{ fontFamily: FONT_BODY, color: C.text }} className="text-sm font-medium">{a.title || humanizeTipo(a.tipo)}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wide" style={{ fontFamily: FONT_MONO, color: cfg.color, backgroundColor: cfg.bg }}>{cfg.label}</span>
                      {isNew && (
                        <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wide" style={{ fontFamily: FONT_MONO, color: C.green, backgroundColor: C.greenDim }}>
                          <Sparkles size={10} /> Novo
                        </span>
                      )}
                    </div>
                    <p style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-xs leading-relaxed">{a.detail || a.mensagem}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[11px]">{relTime(a.timestamp || a.ts)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}