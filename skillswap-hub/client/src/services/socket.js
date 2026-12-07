import { io } from 'socket.io-client'

let socket = null
let currentToken = null

// Same-origin by default (works when the Express server serves the build, or via the Vite proxy in dev)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined

export const initSocket = (token) => {
  // Reuse the existing socket (even while it is still connecting) unless the token changed
  if (socket && currentToken === token) return socket
  if (socket) socket.disconnect()

  currentToken = token
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  })
  socket.on('connect_error', (err) => console.warn('Socket error:', err.message))
  return socket
}

export const getSocket = () => socket

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
    currentToken = null
  }
}

export default { initSocket, getSocket, disconnectSocket }
