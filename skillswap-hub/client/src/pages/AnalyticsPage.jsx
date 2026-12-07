import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../services/api'

function BarChart({ data, color = '#22c55e' }) {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div className="space-y-2">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-zinc-500 w-20 truncate text-right">{item.label}</span>
          <div className="flex-1 h-5 bg-surface-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out flex items-center justify-end pr-2"
              style={{ width: `${(item.value / max) * 100}%`, backgroundColor: color }}>
              <span className="text-xs font-bold text-zinc-900">{item.value}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function LineChart({ data, width = 400, height = 120, color = '#22c55e' }) {
  if (!data || data.length < 2) return (
    <div className="flex items-center justify-center h-20 text-zinc-600 text-sm">No data yet</div>
  )
  const max = Math.max(...data.map(d => d.value), 1)
  const points = data.map((d, i) => ({
    x: (i / (data.length - 1)) * (width - 40) + 20,
    y: height - 20 - ((d.value / max) * (height - 40))
  }))
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const area = `${path} L ${points[points.length - 1].x} ${height - 20} L ${points[0].x} ${height - 20} Z`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id={`grad-line`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#grad-line)" />
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4" fill={color} stroke="#09090b" strokeWidth="2" />
      ))}
      {data.map((d, i) => (
        <text key={i} x={points[i].x} y={height - 4} textAnchor="middle" fontSize="9" fill="#71717a">{d.label}</text>
      ))}
    </svg>
  )
}

function StatSkeleton() {
  return <div className="stat-card animate-pulse"><div className="skeleton h-8 w-16 mb-2" /><div className="skeleton h-3 w-20" /></div>
}

export default function AnalyticsPage() {
  const { user } = useSelector(s => s.auth)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/users/analytics')
      .then(r => setStats(r.data))
      .catch(() => setError('Failed to load analytics'))
      .finally(() => setLoading(false))
  }, [])

  const isAdmin = user?.isAdmin || user?.role === 'admin'

  if (error) return (
    <div className="p-6 text-center text-red-400">{error}</div>
  )

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display text-3xl font-bold">Analytics 📊</h1>
        <p className="text-zinc-400 mt-1">
          {isAdmin ? 'Platform-wide insights and metrics' : 'Your personal performance metrics'}
        </p>
      </div>

      {/* Personal Stats */}
      <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">My Stats</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {loading ? [...Array(6)].map((_, i) => <StatSkeleton key={i} />) : stats && [
          { label: 'Profile Views', value: stats.myStats.profileViews, icon: '👁️', color: 'text-blue-400' },
          { label: 'Swap Requests', value: stats.myStats.swapRequests, icon: '🤝', color: 'text-brand-400' },
          { label: 'Success Rate', value: `${stats.myStats.successRate}%`, icon: '✅', color: 'text-green-400' },
          { label: 'Completed Swaps', value: stats.myStats.completedSwaps, icon: '🔄', color: 'text-yellow-400' },
          { label: 'Sessions Done', value: stats.myStats.sessionsCompleted, icon: '📅', color: 'text-accent-400' },
          { label: 'XP Earned', value: stats.myStats.xpEarned, icon: '⭐', color: 'text-yellow-300' },
        ].map((s, i) => (
          <div key={s.label} className="stat-card animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
            <span className="text-2xl">{s.icon}</span>
            <div className={`stat-value ${s.color}`}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Admin Platform Stats */}
      {isAdmin && (
        <>
          <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">Platform Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {loading ? [...Array(8)].map((_, i) => <StatSkeleton key={i} />) : stats && [
              { label: 'Total Users', value: stats.totalUsers?.toLocaleString(), icon: '👥', color: 'text-brand-400' },
              { label: 'Active Today', value: stats.dailyUsers, icon: '🟢', color: 'text-green-400' },
              { label: 'Active (Week)', value: stats.weeklyUsers, icon: '📆', color: 'text-blue-400' },
              { label: 'Active (Month)', value: stats.monthlyUsers, icon: '🗓️', color: 'text-purple-400' },
              { label: 'Total Swaps', value: stats.totalSwaps, icon: '🔄', color: 'text-accent-400' },
              { label: 'Completed Swaps', value: stats.completedSwaps, icon: '✅', color: 'text-green-400' },
              { label: 'Total Sessions', value: stats.totalSessions, icon: '📅', color: 'text-yellow-400' },
              { label: 'Total XP', value: stats.totalXP?.toLocaleString(), icon: '⭐', color: 'text-yellow-300' },
            ].map((s, i) => (
              <div key={s.label} className="stat-card animate-slide-up" style={{ animationDelay: `${i * 50}ms` }}>
                <span className="text-2xl">{s.icon}</span>
                <div className={`stat-value ${s.color}`}>{s.value ?? '—'}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly growth chart (platform-wide → admins only) */}
        {isAdmin && <div className="card p-6 animate-slide-up">
          <h3 className="font-display font-semibold mb-1">Monthly Growth</h3>
          <p className="text-zinc-500 text-xs mb-4">New user registrations per month</p>
          {loading
            ? <div className="skeleton h-24 rounded-xl" />
            : <LineChart data={stats?.monthlyGrowth || []} color="#22c55e" />
          }
        </div>}

        {/* Top Skills */}
        <div className="card p-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <h3 className="font-display font-semibold mb-1">Top Skills</h3>
          <p className="text-zinc-500 text-xs mb-4">Most popular skills offered on the platform</p>
          {loading
            ? <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-5 rounded-full" />)}</div>
            : stats?.topSkills?.length
              ? <BarChart data={stats.topSkills} color="#a855f7" />
              : <p className="text-zinc-600 text-sm text-center py-4">No skill data yet</p>
          }
        </div>

        {/* Swap Breakdown */}
        {isAdmin && (
          <div className="card p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
            <h3 className="font-display font-semibold mb-1">Swap Breakdown</h3>
            <p className="text-zinc-500 text-xs mb-4">Status distribution of all swap requests</p>
            {loading
              ? <div className="skeleton h-24 rounded-xl" />
              : stats && (
                <BarChart data={[
                  { label: 'Pending', value: stats.pendingSwaps || 0 },
                  { label: 'Completed', value: stats.completedSwaps || 0 },
                  { label: 'Total', value: stats.totalSwaps || 0 },
                ]} color="#3b82f6" />
              )
            }
          </div>
        )}

        {/* Personal Activity */}
        <div className="card-gradient p-6 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <h3 className="font-display font-semibold mb-3">📈 Your Activity</h3>
          {loading
            ? <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
            : stats && (
              <div className="space-y-3">
                {[
                  {
                    icon: '🎯',
                    text: stats.myStats.swapRequests > 0
                      ? `You've made ${stats.myStats.swapRequests} swap requests with a ${stats.myStats.successRate}% success rate.`
                      : 'Start by sending your first swap request to connect with others!'
                  },
                  {
                    icon: '👁️',
                    text: stats.myStats.profileViews > 0
                      ? `Your profile has been viewed ${stats.myStats.profileViews} times. Keep it updated to attract more connections.`
                      : 'Your profile views will appear here as people discover you.'
                  },
                  {
                    icon: '⭐',
                    text: stats.myStats.xpEarned > 0
                      ? `You've earned ${stats.myStats.xpEarned} XP and reached level ${stats.myStats.level}. Keep going!`
                      : 'Complete your profile and start swapping to earn XP.'
                  },
                ].map((tip, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-surface-900/50 rounded-xl">
                    <span className="text-lg flex-shrink-0">{tip.icon}</span>
                    <p className="text-sm text-zinc-300">{tip.text}</p>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      </div>
    </div>
  )
}
