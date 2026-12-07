import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import { useNotifications } from '../context/NotificationContext'
import { NOTIF_ICONS } from '../components/common/notifIcons'

const COLORS = {
  swap_request: 'bg-brand-500/10', swap_accepted: 'bg-green-500/10', swap_rejected: 'bg-red-500/10',
  swap_completed: 'bg-green-500/10', swap_cancelled: 'bg-zinc-500/10', message: 'bg-blue-500/10',
  session: 'bg-purple-500/10', achievement: 'bg-yellow-500/10', rating: 'bg-yellow-500/10', system: 'bg-zinc-500/10',
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const { notifications: items, loading, unreadCount, fetchNotifications, markAsRead, markAllRead, removeNotification } = useNotifications()

  useEffect(() => { fetchNotifications() }, [fetchNotifications])

  const open = (n) => {
    if (!n.isRead) markAsRead(n._id)
    if (n.link) navigate(n.link)
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Notifications</h1>
          {unreadCount > 0 && <p className="text-zinc-400 mt-1 text-sm">{unreadCount} unread</p>}
        </div>
        {unreadCount > 0 && (
          <button onClick={async () => { await markAllRead(); toast.success('All marked as read') }}
            className="btn-ghost text-sm text-brand-400">Mark all read</button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 card">
          <div className="text-5xl mb-4">🔔</div>
          <p className="text-zinc-400">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n, i) => (
            <div key={n._id}
              className={`card p-4 flex items-start gap-4 transition-all duration-200 animate-slide-up ${!n.isRead ? 'border-zinc-700 bg-surface-800' : 'opacity-70'}`}
              style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${COLORS[n.type] || COLORS.system}`}>
                <span className="text-lg">{NOTIF_ICONS[n.type] || NOTIF_ICONS.system}</span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-100">{n.title}</p>
                <p className="text-sm text-zinc-400 leading-relaxed">{n.message}</p>
                <p className="text-xs text-zinc-500 mt-1">
                  {n.createdAt && !isNaN(new Date(n.createdAt)) ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true }) : ''}
                </p>
                {n.link && (
                  <button onClick={() => open(n)} className="text-xs text-brand-400 hover:text-brand-300 mt-1.5 transition-colors">
                    View →
                  </button>
                )}
              </div>

              {!n.isRead && <span className="w-2 h-2 bg-brand-400 rounded-full flex-shrink-0 mt-1.5" />}

              <button onClick={() => removeNotification(n._id)} aria-label="Delete notification"
                className="text-zinc-600 hover:text-zinc-400 transition-colors text-sm flex-shrink-0">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
