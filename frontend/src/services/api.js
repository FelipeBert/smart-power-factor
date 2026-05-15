import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export async function getDevices() {
  const response = await api.get('/devices')
  return response.data
}

export async function getResumo(deviceId) {
  const response = await api.get(`/devices/${deviceId}/resumo`)
  return response.data
}

export async function getLeituras(deviceId) {
  const response = await api.get(`/devices/${deviceId}/leituras?horas=24&limit=200`)
  return response.data
}

export async function getAlertas(deviceId) {
  const response = await api.get(`/devices/${deviceId}/alertas`)
  return response.data
}

export async function getEnergia(deviceId) {
  const response = await api.get(`/devices/${deviceId}/energia?horas=24`)
  return response.data
}