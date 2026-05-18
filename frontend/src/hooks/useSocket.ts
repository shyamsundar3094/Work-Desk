import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuthStore } from '../context/authStore'

let socket: Socket | null = null

export const useSocket = () => {
  const { accessToken } = useAuthStore()
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!accessToken) return
    if (socketRef.current?.connected) return

    socket = io('/', {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    })

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket?.id)
    })

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason)
    })

    socket.on('connect_error', (err) => {
      console.error('[Socket] Error:', err.message)
    })

    socketRef.current = socket

    return () => {
      socket?.disconnect()
      socketRef.current = null
    }
  }, [accessToken])

  return socketRef.current || socket
}

export const getSocket = () => socket

export const joinProjectRoom = (projectId: string) => {
  socket?.emit('join:project', projectId)
}

export const leaveProjectRoom = (projectId: string) => {
  socket?.emit('leave:project', projectId)
}

export const emitTyping = (projectId: string, isTyping: boolean) => {
  socket?.emit(isTyping ? 'typing:start' : 'typing:stop', { projectId })
}
