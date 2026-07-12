import React, { useState, useEffect } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { RefreshCw, Loader2 } from "lucide-react";
import { C, FONT_DISPLAY, FONT_MONO, FONT_BODY } from "../styles/constants";
import SeriesToggle from "../components/SeriesToggle";
import LiveDot from "../components/LiveDot";
import useAutoRefresh from "../hooks/useAutoRefresh";
import { getLeituras } from "../services/api";

const POLL_INTERVAL_MS = 2000;

export default function HistoricoView({ device }) {
  const [series, setSeries] = useState({ fp: true, kvar: true, tensao: false });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const carregarHistorico = async ({ silent = false } = {}) => {
    try {
      if (silent) setSyncing(true);
      else setLoading(true);

      const dadosApi = await getLeituras(device.id);

      const formatados = dadosApi.map(item => ({
        time: new Date(item.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        fp: Number(item.fator_potencia || item.fp), // Aceita as duas nomenclaturas
        kvar: Number(item.potencia_reativa_kvar || item.kvar),
        tensao: Number(item.tensao_v || item.voltage || 220),
      }));
      setData(formatados);
    } catch (err) {
      console.error("Erro ao requisitar série histórica:", err);
    } finally {
      if (silent) setSyncing(false);
      else setLoading(false);
    }
  };

  useEffect(() => {
    if (device?.id) carregarHistorico();
  }, [device.id]);

  useAutoRefresh(() => {
    if (device?.id) carregarHistorico({ silent: true });
  }, POLL_INTERVAL_MS, [device.id]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-xl sm:text-2xl font-bold">
            Histórico de Amostras
          </h1>
          <div className="flex items-center gap-1.5 mt-1">
            <LiveDot color={syncing ? C.teal : C.green} />
            <span style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-[11px]">
              Sincronização automática a cada {POLL_INTERVAL_MS / 1000}s
            </span>
          </div>
        </div>
        <button
          onClick={() => carregarHistorico()}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px]"
          style={{
            fontFamily: FONT_MONO,
            color: C.green,
            backgroundColor: C.greenDim,
            border: `1px solid ${C.greenDeep}`,
          }}
        >
          {loading || syncing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          {loading ? "Processando..." : syncing ? "Sincronizando..." : "Sincronizar Banco"}
        </button>
      </div>

      <div className="rounded-2xl p-4 sm:p-5" style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <span style={{ fontFamily: FONT_BODY, color: C.textMuted }} className="text-xs">
            Últimas leituras consolidadas na memória flash
          </span>
          <div className="flex gap-2 flex-wrap">
            <SeriesToggle label="FP" color={C.green} active={series.fp} onClick={() => setSeries(s => ({...s, fp: !s.fp}))} />
            <SeriesToggle label="kVAr" color={C.amber} active={series.kvar} onClick={() => setSeries(s => ({...s, kvar: !s.kvar}))} />
            <SeriesToggle label="Tensão" color={C.teal} active={series.tensao} onClick={() => setSeries(s => ({...s, tensao: !s.tensao}))} />
          </div>
        </div>

        {loading ? (
          <div className="h-[320px] flex items-center justify-center text-xs" style={{ color: C.textMuted }}>
            <Loader2 className="animate-spin mr-2" size={16} /> Carregando base de dados temporal...
          </div>
        ) : (
          <div style={{ width: "100%", height: 320, opacity: syncing ? 0.75 : 1, transition: "opacity 250ms ease" }}>
            <ResponsiveContainer>
              <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={C.border} strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="time" stroke={C.textFaint} tick={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.textFaint }} />
                <YAxis yAxisId="fp" domain={['dataMin - 0.02', 'dataMax + 0.02']} stroke={C.textFaint} tick={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.textFaint }} width={34} />
                <YAxis yAxisId="right" orientation="right" stroke={C.textFaint} tick={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.textFaint }} width={34} />
                <Tooltip contentStyle={{ backgroundColor: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, fontFamily: FONT_MONO, fontSize: 12 }} labelStyle={{ color: C.textMuted }} />
                {series.fp && <Line yAxisId="fp" type="monotone" dataKey="fp" name="FP" stroke={C.green} strokeWidth={2} dot={false} isAnimationActive={!syncing} />}
                {series.kvar && <Line yAxisId="right" type="monotone" dataKey="kvar" name="kVAr" stroke={C.amber} strokeWidth={2} dot={false} isAnimationActive={!syncing} />}
                {series.tensao && <Line yAxisId="right" type="monotone" dataKey="tensao" name="Tensão" stroke={C.teal} strokeWidth={2} dot={false} isAnimationActive={!syncing} />}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}