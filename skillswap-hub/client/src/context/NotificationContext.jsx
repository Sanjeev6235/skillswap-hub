import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import api from '../services/api'
import { initSocket } from '../services/socket'

const NotificationContext = createContext(null)

const ICONS = {
  swap_request: '🤝', swap_accepted: '✅', swap_rejected: '❌', swap_completed: '🎯', swap_cancelled: '↩️',
  message: '💬', session: '📅', achievement: '🏆', rating: '⭐', system: '🔔',
}

export function NotificationProvider({ children }) {
  const token = useSelector(s => s.auth.token)
  const userId = useSelector(s => s.auth.user?._id)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const unreadCount = notifications.filter(n => !n.isRead).length
  const tokenRef = useRef(token)
  tokenRef.current = token

  const fetchNotifications = useCallback(async () => {
    if (!tokenRef.current) return
    setLoading(true)
    try {
      const res = await api.get('/notifications')
      setNotifications(res.data)
    } catch {
      // silent – the bell simply stays empty
    } finally {
      setLoading(false)
    }
  }, [])

  // Load on login, clear on logout
  useEffect(() => {
    if (token && userId) fetchNotifications()
    else setNotifications([])
  }, [token, userId, fetchNotifications])

  // Live notifications
  useEffect(() => {
    if (!token || !userId) return
    const socket = initSocket(token)

    const handleNotification = (n) => {
      if (!n?._id) return
      setNotifications(prev => (prev.some(p => p._id === n._id) ? prev : [n, ...prev]))

      // Don't toast "new message" if that chat is already open
      if (n.type === 'message' && n.link && window.location.pathname === n.link) return

      toast.custom((t) => (
        <div className={`${t.visible ? 'animate-slide-in-right' : 'opacity-0'} card flex items-start gap-3 p-4 max-w-sm shadow-card-hover`}>
          <span className="text-2xl">{ICONS[n.type] || ICONS.system}</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{n.title}</p>
            <p className="text-xs text-zinc-400 mt-0.5">{n.message}</p>
          </div>
        </div>
      ), { duration: 4000 })
    }

    socket.on('notification', handleNotification)
    return () => socket.off('notification', handleNotification)
  }, [token, userId])

  const markAsRead = async (id) => {
    setNotifications(prev => prev.map(n => (n._id === id ? { ...n, isRead: true } : n)))
    try { await api.put(`/notifications/${id}/read`) } catch { /* optimistic */ }
  }

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    try { await api.put('/notifications/read-all') } catch { /* optimistic */ }
  }

  const removeNotification = async (id) => {
    const prev = notifications
    setNotifications(p => p.filter(n => n._id !== id))
    try { await api.delete(`/notifications/${id}`) } catch {
      setNotifications(prev)
      toast.error('Failed to delete')
    }
  }

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount, loading, fetchNotifications, markAsRead, markAllRead, removeNotification,
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider')
  return ctx
}
