export function connectWebSocket(deviceId, onMessage) {
  const wsUrl = `${import.meta.env.VITE_WS_URL}/${deviceId}`

  const socket = new WebSocket(wsUrl)

  socket.onopen = () => {
    console.log('WebSocket conectado')
  }

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data)
    onMessage(data)
  }

  socket.onclose = () => {
    console.log('WebSocket desconectado')
  }

  return socket
}