import React, { useState, useEffect } from "react";
import { Zap, Activity, Gauge as GaugeIcon, SlidersHorizontal, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { C, FONT_DISPLAY, FONT_MONO, FONT_BODY, fmtClock } from "../styles/constants";
import FPGauge from "../components/FPGauge";
import MetricCard from "../components/MetricCard";
import { getResumo, connectWebSocket } from "../services/api";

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

  // 1. Carrega dados iniciais via HTTP e abre o canal WebSocket para Stream tempo-real
  useEffect(() => {
    let wsInstance = null;

    async function iniciarDashboard() {
      try {
        // Estado inicial da última medição salva
        const dadosIniciais = await getResumo(device.id);
        setLive(prev => ({ ...prev, ...dadosIniciais, lastUpdate: Date.now() }));
      } catch (err) {
        console.error("Erro ao buscar resumo inicial:", err);
      }

      // Escuta em tempo real as telemetrias disparadas pelo controlador
      wsInstance = connectWebSocket(device.id, (novaLeitura) => {
        setLive((prev) => ({
          ...prev,
          tensao: novaLeitura.tensao ?? prev.tensao,
          corrente: novaLeitura.corrente ?? prev.corrente,
          kvar: novaLeitura.kvar ?? prev.kvar,
          fpAtual: novaLeitura.fpAtual ?? prev.fpAtual,
          estagiosAtivos: novaLeitura.estagiosAtivos ?? prev.estagiosAtivos,
          lastUpdate: Date.now()
        }));
      });
    }

    if (device?.id) {
      iniciarDashboard();
    }

    return () => {
      if (wsInstance) wsInstance.close();
    };
  }, [device.id]);

  const delta = live.fpAtual - live.fpAlvo;
  const deltaOk = delta >= 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 style={{ fontFamily: FONT_DISPLAY, color: C.text }} className="text-xl sm:text-2xl font-bold">
            Painel — {device.local || "Geral"}
          </h1>
          <p style={{ fontFamily: FONT_MONO, color: C.textFaint }} className="text-xs mt-1">
            Stream ativo via WebSocket: {fmtClock(live.lastUpdate)} · loop local ≤83ms
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg px-3 py-1.5" style={{ backgroundColor: C.surfaceSolid, border: `1px solid ${C.border}` }}>
          <SlidersHorizontal size={14} color={C.teal} />
          <span style={{ fontFamily: FONT_MONO, color: C.text }} className="text-xs">
            {live.estagiosAtivos}/{live.estagiosTotal} estágios ativos do banco de capacitores
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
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
    </div>
  );
}