import React, { useState, useEffect } from "react";
import { Zap, Activity, Gauge as GaugeIcon, SlidersHorizontal, TrendingUp, TrendingDown, Minus, FileText } from "lucide-react";
import { C, FONT_DISPLAY, FONT_MONO, FONT_BODY, fmtClock } from "../styles/constants";
import FPGauge from "../components/FPGauge";
import MetricCard from "../components/MetricCard";
import LiveDot from "../components/LiveDot";
import ReportModal from "../components/ReportModal";
import useAutoRefresh from "../hooks/useAutoRefresh";
import { getResumo } from "../services/api";

const POLL_INTERVAL_MS = 2000;
const STALE_AFTER_MS = 8000;
const WATCHDOG_INTERVAL_MS = 2000;

export default function DashboardView({ device }) {
  const [live, setLive] = useState({
    tensao: 0,
    corrente: 0,
    kvar: 0,
    fpAtual: 0,
    fpAlvo: 0.92,
    estagiosAtivos: 0,
    estagiosTotal: 6,
    lastUpdate: Date.now(),
  });
  const [stale, setStale] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const atualizar = async ({ silent = false } = {}) => {
    try {
      const dados = await getResumo(device.id);
      setLive((prev) => ({ ...prev, ...dados, lastUpdate: Date.now() }));
      setStale(false);
    } catch (err) {
      console.error("Erro ao atualizar resumo:", err);
    }
  };

  useEffect(() => {
    if (device?.id) atualizar();
  }, [device.id]);

  useAutoRefresh(() => {
    if (device?.id) atualizar({ silent: true });
  }, POLL_INTERVAL_MS, [device.id]);

  useEffect(() => {
    const watchdog = setInterval(() => {
      if (Date.now() - live.lastUpdate > STALE_AFTER_MS) setStale(true);
    }, WATCHDOG_INTERVAL_MS);
    return () => clearInterval(watchdog);
  }, [live.lastUpdate]);

  const delta = live.fpAtual - live.fpAlvo;
  const deltaOk = delta >= 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-xl sm:text-2xl font-bold">
            Painel — {device.local || "Geral"}
          </h1>
          <div className="flex items-center gap-1.5 mt-1">
            <LiveDot color={stale ? C.amber : C.green} />
            <p style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-xs">
              {stale
                ? "Sem atualização recente — tentando reconectar…"
                : `Atualizado automaticamente: ${fmtClock(live.lastUpdate)} · a cada ${POLL_INTERVAL_MS / 1000}s`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 rounded-lg px-3 py-1.5" style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}>
            <SlidersHorizontal size={14} color={C.teal} />
            <span style={{ fontFamily: FONT_MONO, color: C.text }} className="text-xs">
              {live.estagiosAtivos}/{live.estagiosTotal} estágios ativos do banco de capacitores
            </span>
          </div>
          <button
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
            style={{
              fontFamily: FONT_DISPLAY,
              color: C.text,
              backgroundColor: C.surfaceSolid,
              border: `1px solid ${C.border}`,
            }}
          >
            <FileText size={14} color={C.green} /> Gerar Relatório
          </button>
        </div>
      </div>

      <div
        className="grid grid-cols-1 lg:grid-cols-5 gap-4"
        style={{ opacity: stale ? 0.85 : 1, transition: "opacity 300ms ease" }}
      >
        <div className="lg:col-span-2 rounded-2xl p-5 flex flex-col items-center justify-center" style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}>
          <FPGauge value={live.fpAtual} target={live.fpAlvo} />
          <div className="w-full flex items-center justify-center gap-2 mt-2">
            {deltaOk ? <TrendingUp size={14} color={C.green} /> : <TrendingDown size={14} color={C.red} />}
            <span style={{ fontFamily: FONT_MONO, color: deltaOk ? C.green : C.red }} className="text-xs">
              {deltaOk ? "+" : ""}{delta.toFixed(2)} vs. meta ({deltaOk ? "Suficiente" : "Multa indutiva"})
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 grid grid-cols-2 gap-4">
          <MetricCard
            icon={Zap}
            label="Tensão Eficaz"
            value={Number(live.tensao || 0).toFixed(1)}
            unit="V"
            accent={C.teal}
            sub="ZMPT101B · Amostragem direta"
          />
          <MetricCard
            icon={Activity}
            label="Corrente RMS"
            value={Number(live.corrente || 0).toFixed(2)}
            unit="A"
            accent={C.amber}
            sub="SCT-013 · Núcleo partido"
          />
          <MetricCard
            icon={GaugeIcon}
            label="Potência Reativa"
            value={Number(live.kvar || 0).toFixed(2)}
            unit="kVAr"
            accent={C.green}
            sub="Carga indutiva residual calculada"
          />

          <div className="rounded-xl p-4 flex flex-col justify-between" style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}>
            <span style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-[11px] uppercase tracking-wider mb-3">
              Fator de Potência Alvo
            </span>
            <div className="flex items-end gap-4">
              <div>
                <div style={{ fontFamily: FONT_MONO, color: C.textMuted }} className="text-[11px]">Meta limiar</div>
                <div style={{ fontFamily: FONT_MONO, color: C.text }} className="text-xl font-semibold tabular-nums">{live.fpAlvo.toFixed(2)}</div>
              </div>
              <Minus size={14} color={C.textFaint} />
              <div>
                <div style={{ fontFamily: FONT_MONO, color: C.textMuted }} className="text-[11px]">Lido agora</div>
                <div style={{ fontFamily: FONT_MONO, color: deltaOk ? C.green : C.red }} className="text-xl font-semibold tabular-nums">{live.fpAtual.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        deviceName={device?.name}
      />
    </div>
  );
}