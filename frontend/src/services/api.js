import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export async function getDevices() {
  const response = await api.get('/devices')

  console.log("STATUS DA REQUISIÇÃO:", response.status);
    console.log("DADOS QUE CHEGARAM DO BACKEND:", response.data);
    
  if (Array.isArray(response.data) && typeof response.data[0] === 'string') {
    return response.data.map(id => ({
      id: id,
      name: id.toUpperCase(),
      local: "Planta Industrial",
      status: "online", 
      firmware: "v1.4.2"
    }))
  }
  return response.data
}

export async function getResumo(deviceId) {
  const response = await api.get(`/devices/${deviceId}/resumo`)
  const d = response.data
  // Normaliza o retorno do backend para o formato curto que o DashboardView usa
  return {
    device_id: d.device_id,
    tensao: d.tensao_v ?? 0,
    corrente: d.corrente_a ?? 0,
    kvar: d.potencia_reativa_kvar ?? 0,
    fpAtual: d.fator_potencia ?? 0,
    alertasAtivos: d.alertas_ativos ?? 0
  }
}

export async function getLeituras(deviceId) {
  const response = await api.get(`/devices/${deviceId}/leituras?horas=24&limit=200`)
  return response.data
}

export async function getAlertas(deviceId) {
  const response = await api.get(`/devices/${deviceId}/alertas`)
  return response.data
}

export function connectWebSocket(deviceId, onMessage) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const base = import.meta.env.VITE_WS_URL || ''
  
  // Garante a concatenação correta do deviceId em qualquer cenário de string do ENV
  const wsUrl = base.startsWith('ws') 
    ? `${base}/${deviceId}`
    : `${protocol}//${window.location.host}${base}/${deviceId}`

  const socket = new WebSocket(wsUrl)

  socket.onopen = () => console.log('WebSocket conectado:', wsUrl)
  socket.onclose = () => console.log('WebSocket desconectado')
  socket.onerror = (err) => console.error('WebSocket erro:', err)

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      // Normaliza também os dados vindos via WebSocket caso venham no padrão do banco
      const dadosNormalizados = {
        tensao: data.tensao ?? data.tensao_v ?? null,
        corrente: data.corrente ?? data.corrente_a ?? null,
        kvar: data.kvar ?? data.potencia_reativa_kvar ?? null,
        fpAtual: data.fpAtual ?? data.fator_potencia ?? null,
        estagiosAtivos: data.estagiosAtivos ?? data.estagios_ativos ?? null,
      }
      onMessage(dadosNormalizados)
    } catch (e) {
      console.warn('Mensagem WebSocket não é JSON válido:', event.data)
    }
  }

  return socket
}