import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import { formatDistanceToNow } from 'date-fns'

function StatSkeleton() {
  return <div className="card p-5 animate-pulse"><div className="skeleton h-8 w-16 mb-2" /><div className="skeleton h-3 w-20" /></div>
}

function TableSkeleton() {
  return [...Array(5)].map((_, i) => (
    <tr key={i}><td colSpan={7} className="px-5 py-3">
      <div className="flex items-center gap-3">
        <div className="skeleton w-8 h-8 rounded-full" />
        <div className="skeleton h-3 w-32 rounded" />
        <div className="skeleton h-3 w-40 rounded ml-4" />
      </div>
    </td></tr>
  ))
}

export default function AdminPage() {
  const { user } = useSelector(s => s.auth)
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [togglingBan, setTogglingBan] = useState(null)

  useEffect(() => {
    if (!user?.isAdmin && user?.role !== 'admin') {
      navigate('/')
      return
    }
    loadData()
  }, [user])

  const loadData = async () => {
    try {
      setLoading(true)
      const [statsRes, usersRes] = await Promise.all([
        api.get('/users/admin/stats'),
        api.get('/users/all')
      ])
      setStats(statsRes.data)
      setUsers(usersRes.data.users || usersRes.data)
      setTotal(usersRes.data.total || usersRes.data.length || 0)
    } catch {
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  const handleBanToggle = async (id, isBanned) => {
    try {
      setTogglingBan(id)
      const { data } = await api.put(`/users/${id}/ban`)
      setUsers(prev => prev.map(u => u._id === id ? { ...u, isBanned: data.isBanned, isActive: data.isActive } : u))
      toast.success(data.message)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    } finally {
      setTogglingBan(null)
    }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Permanently delete ${name}? This cannot be undone.`)) return
    try {
      setDeleting(id)
      await api.delete(`/users/${id}`)
      setUsers(prev => prev.filter(u => u._id !== id))
      toast.success('User deleted')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete')
    } finally {
      setDeleting(null)
    }
  }

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  )

  const statCards = stats ? [
    { label: 'Total Users', value: stats.totalUsers, icon: '👥', color: 'text-blue-400' },
    { label: 'Active Users', value: stats.activeUsers, icon: '🟢', color: 'text-brand-400' },
    { label: 'Banned Users', value: stats.bannedUsers, icon: '🚫', color: 'text-red-400' },
    { label: 'Total Swaps', value: stats.totalSwaps, icon: '🔄', color: 'text-purple-400' },
    { label: 'Completed Swaps', value: stats.completedSwaps, icon: '✅', color: 'text-green-400' },
    { label: 'Total Sessions', value: stats.totalSessions, icon: '📅', color: 'text-yellow-400' },
    { label: 'Total XP Earned', value: stats.totalXP?.toLocaleString(), icon: '⭐', color: 'text-yellow-300' },
    { label: 'Profile Views', value: stats.totalProfileViews?.toLocaleString(), icon: '👁️', color: 'text-accent-400' },
  ] : []

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-2xl">🛡️</span>
        <div>
          <h1 className="font-display text-3xl font-bold">Admin Panel</h1>
          <p className="text-zinc-400 mt-0.5 text-sm">Platform management · {total} total users</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {loading
          ? [...Array(8)].map((_, i) => <StatSkeleton key={i} />)
          : statCards.map(s => (
            <div key={s.label} className="card p-5">
              <div className="text-2xl mb-2">{s.icon}</div>
              <div className={`font-display text-3xl font-bold ${s.color}`}>{s.value ?? '—'}</div>
              <div className="text-zinc-500 text-xs mt-1">{s.label}</div>
            </div>
          ))
        }
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between gap-4 flex-wrap">
          <h2 className="font-display font-semibold">All Users ({filtered.length})</h2>
          <input className="input w-64" placeholder="Search by name or email…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-800 text-left">
                {['User', 'Email', 'Role', 'Skills', 'XP / Level', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-5 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {loading
                ? <TableSkeleton />
                : filtered.map(u => (
                  <tr key={u._id} className={`hover:bg-surface-800/50 transition-colors ${u.isBanned ? 'opacity-50' : ''}`}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold text-sm overflow-hidden flex-shrink-0">
                          {u.profilePic
                            ? <img src={u.profilePic} className="w-full h-full object-cover" alt="" />
                            : u.name?.[0]?.toUpperCase()
                          }
                        </div>
                        <div>
                          <p className="text-sm font-medium text-zinc-100">{u.name}</p>
                          <p className="text-xs text-zinc-600">{formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-400">{u.email}</td>
                    <td className="px-5 py-4">
                      <span className={`badge ${u.isAdmin || u.role === 'admin' ? 'bg-red-500/15 text-red-400' : u.role === 'moderator' ? 'bg-blue-500/15 text-blue-400' : 'bg-zinc-800 text-zinc-400'}`}>
                        {u.role || (u.isAdmin ? 'admin' : 'user')}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-400">
                      <span className="text-brand-400">{u.skillsOffered?.length || 0}</span> /
                      <span className="text-accent-400"> {u.skillsWanted?.length || 0}</span>
                    </td>
                    <td className="px-5 py-4 text-sm">
                      <span className="text-yellow-400 font-semibold">{u.xp || 0}</span>
                      <span className="text-zinc-600"> · L{u.level || 1}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={u.isBanned ? 'badge-rejected' : u.isActive ? 'badge-accepted' : 'badge'}>
                        {u.isBanned ? 'Banned' : u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {!u.isAdmin && u.role !== 'admin' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleBanToggle(u._id, u.isBanned)}
                            disabled={togglingBan === u._id}
                            className={u.isBanned
                              ? 'btn-secondary text-xs py-1 px-3 text-brand-400 border-brand-500/30 disabled:opacity-50'
                              : 'btn-danger text-xs py-1 px-3 disabled:opacity-50'
                            }>
                            {togglingBan === u._id ? '…' : u.isBanned ? 'Unban' : 'Ban'}
                          </button>
                          <button
                            onClick={() => handleDelete(u._id, u.name)}
                            disabled={deleting === u._id}
                            className="text-red-500 hover:text-red-400 text-xs disabled:opacity-50 px-2">
                            {deleting === u._id ? '…' : '🗑'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="text-center py-10 text-zinc-500">No users found</div>
        )}
      </div>
    </div>
  )
}
