import React, { useState, useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { C, FONT_DISPLAY, FONT_BODY } from "../styles/constants";
import { getAlertas } from "../services/api";

const ALERTS_POLL_INTERVAL_MS = 8000;
const TOAST_DURATION_MS = 9000;
const MAX_TOASTS = 4;

function parseTimestamp(raw) {
  if (!raw) return NaN;
  const cleaned = String(raw)
    .trim()
    .replace(" ", "T")
    .replace(/\s?([+-]\d{2})(\d{2})$/, "$1:$2");
  const t = new Date(cleaned).getTime();
  return Number.isNaN(t) ? NaN : t;
}

function humanizeTipo(tipo) {
  if (!tipo) return "Alerta";
  const overrides = { fp: "FP" };
  return tipo
    .split("_")
    .map((w) => overrides[w.toLowerCase()] || w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function getSeverityStyle(severidade) {
  const s = String(severidade || "").toLowerCase();
  if (["critical", "critico", "crítico"].includes(s)) return { color: C.red, bg: C.redDim };
  if (["warn", "warning", "atencao", "atenção"].includes(s)) return { color: C.amber, bg: C.amberDim };
  return { color: C.teal, bg: C.tealDim };
}

export default function NotificationCenter({ deviceId }) {
  const [toasts, setToasts] = useState([]);

  const lastSeenAtRef = useRef(null);

  const pushToast = (toast) => {
    setToasts((prev) => [{ id: toast.id ?? `${Date.now()}-${Math.random()}`, ...toast }, ...prev].slice(0, MAX_TOASTS));
  };

  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    lastSeenAtRef.current = null;
    setToasts([]);
  }, [deviceId]);

  useEffect(() => {
    if (!deviceId) return undefined;
    let cancelled = false;

    async function checkAlertas() {
      try {
        const data = await getAlertas(deviceId);
        if (cancelled || !Array.isArray(data) || data.length === 0) return;

        const comTimestamp = data
          .map((a) => ({ ...a, _ts: parseTimestamp(a.timestamp || a.ts) }))
          .filter((a) => !Number.isNaN(a._ts));

        if (comTimestamp.length === 0) return;

        const maiorTimestamp = Math.max(...comTimestamp.map((a) => a._ts));

        if (lastSeenAtRef.current === null) {
          lastSeenAtRef.current = maiorTimestamp;
          return;
        }

        const cursor = lastSeenAtRef.current;
        const novos = comTimestamp
          .filter((a) => a._ts > cursor)
          .sort((a, b) => a._ts - b._ts);

        novos.forEach((a) =>
          pushToast({
            id: `${a.id}-${a._ts}`,
            title: humanizeTipo(a.tipo),
            detail: a.mensagem || a.detail || "",
            severidade: a.severidade || a.severity,
          })
        );

        lastSeenAtRef.current = Math.max(cursor, maiorTimestamp);
      } catch (err) {
        console.error("Erro ao checar alertas:", err);
      }
    }

    checkAlertas();
    const interval = setInterval(checkAlertas, ALERTS_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [deviceId]);

  useEffect(() => {
    if (toasts.length === 0) return undefined;
    const timers = toasts.map((t) => setTimeout(() => dismiss(t.id), TOAST_DURATION_MS));
    return () => timers.forEach(clearTimeout);
  }, [toasts]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-xs pointer-events-none">
      <style>{`
        @keyframes ecophaseToastPopIn {
          from { opacity: 0; transform: translateX(24px) scale(0.96); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
      `}</style>
      {toasts.map((t) => {
        const style = getSeverityStyle(t.severidade);
        return (
          <div
            key={t.id}
            className="rounded-xl p-3 flex items-start gap-2 pointer-events-auto"
            style={{
              backgroundColor: C.surfaceSolid,
              border: `1px solid ${style.color}`,
              boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
              animation: "ecophaseToastPopIn 280ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <div className="rounded-lg p-1.5 shrink-0" style={{ backgroundColor: style.bg }}>
              <AlertTriangle size={14} color={style.color} />
            </div>
            <div className="flex-1 min-w-0">
              <div style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-xs font-semibold">
                {t.title}
              </div>
              {t.detail && (
                <p style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-[11px] mt-0.5 leading-snug">
                  {t.detail}
                </p>
              )}
            </div>
            <button onClick={() => dismiss(t.id)} style={{ color: C.textFaint }} className="shrink-0">
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}