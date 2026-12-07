import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '../../context/NotificationContext'
import { formatDistanceToNow } from 'date-fns'
import { NOTIF_ICONS } from './notifIcons'

const ago = (d) => {
  const date = new Date(d)
  return isNaN(date) ? '' : formatDistanceToNow(date, { addSuffix: true })
}

export default function NotificationDropdown({ onClose }) {
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications()
  const navigate = useNavigate()
  const ref = useRef()

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  const handleClick = (n) => {
    if (!n.isRead) markAsRead(n._id)
    onClose()
    if (n.link) navigate(n.link)
  }

  return (
    <div ref={ref} className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] card shadow-card-hover z-50 overflow-hidden animate-scale-in">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <h3 className="font-display font-semibold text-sm">Notifications</h3>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-xs text-brand-400 hover:text-brand-300 transition-colors">
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-96 overflow-y-auto scroll-area">
        {notifications.length === 0 ? (
          <div className="py-12 text-center">
            <div className="text-4xl mb-3">🔕</div>
            <p className="text-zinc-500 text-sm">All caught up!</p>
          </div>
        ) : (
          notifications.slice(0, 10).map(n => (
            <div key={n._id} onClick={() => handleClick(n)}
              className={`notification-item border-b border-zinc-800/50 last:border-0 ${!n.isRead ? 'bg-brand-500/5' : ''}`}>
              <span className="text-xl flex-shrink-0">{NOTIF_ICONS[n.type] || NOTIF_ICONS.system}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-100 truncate">{n.title}</p>
                <p className="text-xs text-zinc-400 truncate-2 mt-0.5">{n.message}</p>
                <p className="text-xs text-zinc-600 mt-1">{ago(n.createdAt)}</p>
              </div>
              {!n.isRead && <span className="notification-dot" />}
            </div>
          ))
        )}
      </div>

      <div className="px-4 py-3 border-t border-zinc-800">
        <button onClick={() => { navigate('/notifications'); onClose() }} className="text-xs text-brand-400 hover:text-brand-300 w-full text-center transition-colors">
          View all notifications →
        </button>
      </div>
    </div>
  )
}
