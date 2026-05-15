import { useEffect, useState } from 'react'

import Navbar from '../components/Navbar'
import MetricCard from '../components/MetricCard'
import AlertsTable from '../components/AlertsTable'

import FPChart from '../components/Charts/FPChart'
import VoltageChart from '../components/Charts/VoltageChart'
import PowerChart from '../components/Charts/PowerChart'

import {
  getDevices,
  getResumo,
  getLeituras,
  getAlertas,
} from '../services/api'

import { connectWebSocket } from '../services/websocket'

export default function Dashboard() {
  const [deviceId, setDeviceId] = useState('')
  const [devices, setDevices] = useState([])
  const [resumo, setResumo] = useState(null)
  const [leituras, setLeituras] = useState([])
  const [alertas, setAlertas] = useState([])

  useEffect(() => {
    async function loadDevices() {
      const data = await getDevices()
      setDevices(data)

      if (data.length > 0) {
        setDeviceId(data[0])
      }
       }
    loadDevices()
  }, [])

  useEffect(() => {
    if (!deviceId) return

    async function loadData() {
      const resumoData = await getResumo(deviceId)
      const leiturasData = await getLeituras(deviceId)
      const alertasData = await getAlertas(deviceId)

      setResumo(resumoData)
      setLeituras(leiturasData)
      setAlertas(alertasData)
    }

    loadData()

    const socket = connectWebSocket(deviceId, (event) => {
      if (event.tipo === 'leitura') {
        setResumo((prev) => ({
          ...prev,
          fator_potencia: event.fator_potencia,
          tensao_v: event.tensao_v,
          corrente_a: event.corrente_a,
          potencia_ativa_kw: event.potencia_ativa_kw,
          potencia_reativa_kvar: event.potencia_reativa_kvar,
          frequencia_hz: event.frequencia_hz,
          qualidade_fp: event.qualidade_fp,
        }))

        setLeituras((prev) => [...prev.slice(-199), event])
      }
       })

    return () => socket.close()
  }, [deviceId])

  if (!resumo) {
    return (
      <div className="p-10 text-white">
        Carregando dashboard...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />

      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-slate-400">
              Monitoramento em tempo real
            </p>
          </div>

          <select
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2"
          >
            {devices.map((device) => (
              <option key={device} value={device}>
                {device}
              </option>
            ))}
          </select>
        </div>
         <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
          <MetricCard
            title="Fator de Potência"
            value={resumo.fator_potencia?.toFixed(3)}
            unit="FP"
            status={resumo.qualidade_fp}
          />

          <MetricCard
            title="Tensão"
            value={resumo.tensao_v?.toFixed(1)}
            unit="V"
          />

          <MetricCard
            title="Corrente"
            value={resumo.corrente_a?.toFixed(2)}
            unit="A"
          />

          <MetricCard
            title="Potência Ativa"
            value={resumo.potencia_ativa_kw?.toFixed(3)}
            unit="kW"
          />

          <MetricCard
            title="Potência Reativa"
            value={resumo.potencia_reativa_kvar?.toFixed(3)}
            unit="kVAr"
          />

          <MetricCard
            title="Frequência"
            value={resumo.frequencia_hz?.toFixed(2)}
            unit="Hz"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <FPChart data={leituras} />
          <VoltageChart data={leituras} />
        </div>

        <div className="mb-8">
          <PowerChart data={leituras} />
        </div>

        <AlertsTable alerts={alertas} />
      </div>
    </div>
  )
}