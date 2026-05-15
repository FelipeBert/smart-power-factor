export function connectWebSocket(deviceId, onMessage) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const base = import.meta.env.VITE_WS_URL
  const wsUrl = `${protocol}//${window.location.host}${base}/${deviceId}`

  const socket = new WebSocket(wsUrl)

  socket.onopen = () => {
    console.log('WebSocket conectado:', wsUrl)
  }

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      onMessage(data)
    } catch (e) {
      console.warn('Mensagem WebSocket não é JSON válido:', event.data)
    }
  }

  socket.onclose = () => {
    console.log('WebSocket desconectado')
  }

  socket.onerror = (err) => {
    console.error('WebSocket erro:', err)
  }

  return socket
}