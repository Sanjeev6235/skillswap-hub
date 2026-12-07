import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import api from '../services/api'
import toast from 'react-hot-toast'
import SwapRequestModal from '../components/swap/SwapRequestModal'
import Avatar from '../components/common/Avatar'
import { xpProgress } from '../utils/xp'

const SkeletonCard = () => (
  <div className="card p-5 animate-pulse">
    <div className="flex items-center gap-3 mb-3">
      <div className="skeleton w-12 h-12 rounded-2xl" />
      <div className="flex-1">
        <div className="skeleton h-4 w-32 mb-2 rounded" />
        <div className="skeleton h-3 w-20 rounded" />
      </div>
    </div>
    <div className="skeleton h-3 w-full mb-2 rounded" />
    <div className="skeleton h-3 w-2/3 rounded" />
  </div>
)

const StatCard = ({ label, value, icon, color, to }) => {
  const navigate = useNavigate()
  return (
    <div onClick={() => to && navigate(to)}
      className={`stat-card ${to ? 'cursor-pointer hover:border-zinc-600' : ''}`}>
      <div className="flex items-center justify-between">
        <span className="text-2xl">{icon}</span>
        {to && <span className="text-zinc-600 text-xs">→</span>}
      </div>
      <div className={`stat-value ${color}`}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useSelector(state => state.auth)
  const { onlineUsers } = useSelector(state => state.chat)
  const navigate = useNavigate()
  const [suggestions, setSuggestions] = useState([])
  const [swaps, setSwaps] = useState([])
  const [trendingSkills, setTrendingSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [swapTarget, setSwapTarget] = useState(null)

  const xp = user?.xp || 0
  const { level, pct, toNext, next } = xpProgress(xp)
  const xpPct = pct / 100

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sugRes, swapRes, analyticsRes] = await Promise.all([
          api.get('/users/suggestions'),
          api.get('/swaps'),
          api.get('/users/analytics').catch(() => ({ data: null }))
        ])
        setSuggestions(sugRes.data.slice(0, 6))
        setSwaps(swapRes.data)
        // Use real top skills from analytics for trending
        if (analyticsRes.data?.topSkills?.length) {
          setTrendingSkills(analyticsRes.data.topSkills.slice(0, 8).map(s => s.label))
        }
      } catch {
        toast.error('Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const pendingSwaps = swaps.filter(s => s.status === 'pending').length
  const activeSwaps  = swaps.filter(s => s.status === 'accepted').length
  const profileComplete = Math.min(100, [
    user?.name, user?.bio, user?.profilePic,
    user?.skillsOffered?.length > 0, user?.skillsWanted?.length > 0,
    user?.experienceLevel
  ].filter(Boolean).length / 6 * 100)

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-8">
      {/* Welcome + XP */}
      <div className="card-gradient p-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative flex-shrink-0">
            <Avatar user={user} size="lg" />
            {onlineUsers?.includes(user?._id) && <span className="dot-online" />}
          </div>
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold">
              Welcome back, <span className="text-gradient">{user?.name?.split(' ')[0]}</span>! 👋
            </h1>
            <p className="text-zinc-400 text-sm mt-0.5">{user?.experienceLevel} · Level {level}</p>
            <div className="mt-3 max-w-xs">
              <div className="flex justify-between text-xs text-zinc-500 mb-1">
                <span>{xp} XP</span>
                <span>{next != null ? `${toNext} XP to Level ${level + 1}` : 'Max level!'}</span>
              </div>
              <div className="xp-bar">
                <div className="xp-fill" style={{ width: `${xpPct * 100}%` }} />
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Link to="/profile/edit" className="btn-secondary text-sm">Edit Profile</Link>
            <Link to="/explore" className="btn-primary text-sm">Find Mentors</Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-slide-up">
        <StatCard label="Pending Swaps" value={pendingSwaps} icon="⏳" color="text-yellow-400" to="/swaps" />
        <StatCard label="Active Swaps" value={activeSwaps} icon="🔄" color="text-brand-400" to="/swaps" />
        <StatCard label="Online Users" value={onlineUsers?.length || 0} icon="🟢" color="text-green-400" to="/explore" />
        <StatCard label="Your Rating" value={user?.rating ? `${Number(user.rating).toFixed(1)}⭐` : 'New'} icon="⭐" color="text-gold-400" to="/profile" />
      </div>

      {/* Profile completeness */}
      {profileComplete < 100 && (
        <div className="card p-5 border-brand-500/20 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">✨</span>
              <h3 className="font-display font-semibold text-sm">Complete Your Profile</h3>
            </div>
            <span className="text-brand-400 font-bold text-sm">{Math.round(profileComplete)}%</span>
          </div>
          <div className="progress-bar mb-3">
            <div className="progress-fill bg-gradient-to-r from-brand-500 to-accent-500" style={{ width: `${profileComplete}%` }} />
          </div>
          <div className="flex flex-wrap gap-2">
            {!user?.bio && <span className="badge bg-yellow-500/15 text-yellow-400">+ Add bio</span>}
            {!user?.profilePic && <span className="badge bg-yellow-500/15 text-yellow-400">+ Profile photo</span>}
            {(!user?.skillsOffered?.length) && <span className="badge bg-yellow-500/15 text-yellow-400">+ Skills offered</span>}
            {(!user?.skillsWanted?.length) && <span className="badge bg-yellow-500/15 text-yellow-400">+ Skills wanted</span>}
          </div>
          <Link to="/profile/edit" className="btn-ghost text-brand-400 text-xs mt-3 pl-0">Complete profile →</Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Match Suggestions */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Suggested Matches 🎯</h2>
            <Link to="/explore" className="text-xs text-brand-400 hover:text-brand-300 transition-colors">View all →</Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="text-5xl mb-4">🔍</div>
              <p className="font-display font-semibold text-zinc-300 mb-2">No suggestions yet</p>
              <p className="text-zinc-500 text-sm mb-4">Add skills to your profile to get personalized matches</p>
              <Link to="/profile/edit" className="btn-primary text-sm">Add Skills</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {suggestions.map((u, i) => (
                <div key={u._id}
                  className="card-hover p-5 animate-slide-up group"
                  style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="flex items-start gap-3 mb-3">
                    <div className="relative flex-shrink-0">
                      <Avatar user={u} size="md" />
                      {onlineUsers?.includes(u._id) && <span className="dot-online" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-display font-semibold text-sm truncate">{u.name}</p>
                        {u.rating >= 4.8 && <span className="text-xs">🏆</span>}
                      </div>
                      <p className="text-zinc-500 text-xs">{u.experienceLevel}</p>
                      {u.rating > 0 && (
                        <div className="flex items-center gap-1 text-xs text-zinc-400 mt-0.5">
                          <span className="text-gold-400">★</span>
                          <span>{Number(u.rating).toFixed(1)}</span>
                          <span className="text-zinc-600">({u.ratingCount})</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {u.bio && <p className="text-zinc-400 text-xs truncate-2 mb-3">{u.bio}</p>}
                  <div className="mb-3">
                    <p className="text-xs text-zinc-600 mb-1">Offers</p>
                    <div className="flex flex-wrap gap-1">
                      {u.skillsOffered?.slice(0, 3).map(s => <span key={s} className="skill-tag-offer">{s}</span>)}
                    </div>
                  </div>
                  <div className="mb-4">
                    <p className="text-xs text-zinc-600 mb-1">Wants</p>
                    <div className="flex flex-wrap gap-1">
                      {u.skillsWanted?.slice(0, 3).map(s => <span key={s} className="skill-tag-want">{s}</span>)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setSwapTarget(u)} className="btn-primary text-xs py-1.5 flex-1">
                      🤝 Request Swap
                    </button>
                    <button onClick={() => navigate(`/users/${u._id}`)} className="btn-secondary text-xs py-1.5 px-3">
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          {/* Recent Swaps */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-sm">Recent Swaps</h3>
              <Link to="/swaps" className="text-xs text-brand-400 hover:text-brand-300">All →</Link>
            </div>
            {loading ? (
              <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
            ) : swaps.length === 0 ? (
              <div className="text-center py-6">
                <div className="text-3xl mb-2">🤝</div>
                <p className="text-zinc-500 text-xs">No swaps yet. Start exploring!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {swaps.slice(0, 5).map(swap => {
                  const other = swap.senderId?._id === user?._id ? swap.receiverId : swap.senderId
                  return (
                    <div key={swap._id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-surface-800 transition-colors cursor-pointer"
                      onClick={() => navigate('/swaps')}>
                      <Avatar user={other} size="md" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{other?.name}</p>
                        <p className="text-xs text-zinc-500 truncate">{swap.skillOffered} ↔ {swap.skillRequested}</p>
                      </div>
                      <span className={`badge ${swap.status === 'pending' ? 'badge-pending' : ['accepted', 'completed'].includes(swap.status) ? 'badge-accepted' : 'badge-rejected'}`}>
                        {swap.status}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Trending Skills — real data from analytics */}
          <div className="card p-5">
            <h3 className="font-display font-semibold text-sm mb-3">🔥 Trending Skills</h3>
            {loading ? (
              <div className="flex flex-wrap gap-2">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-6 w-16 rounded-full" />)}</div>
            ) : trendingSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {trendingSkills.map(skill => (
                  <button key={skill} onClick={() => navigate(`/explore?skill=${encodeURIComponent(skill)}`)}
                    className="filter-chip text-xs hover:border-brand-500/50 hover:text-brand-400">
                    {skill}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-zinc-600 text-xs">No trending skills yet — be the first to add some!</p>
            )}
          </div>

          {/* Quick actions */}
          <div className="card p-5">
            <h3 className="font-display font-semibold text-sm mb-3">⚡ Quick Actions</h3>
            <div className="space-y-2">
              {[
                { label: 'Browse Mentors', icon: '🔍', to: '/explore' },
                { label: 'Book a Session', icon: '📅', to: '/sessions' },
                { label: 'Join Discussion', icon: '🗣️', to: '/forum' },
                { label: 'View Leaderboard', icon: '🏆', to: '/leaderboard' },
              ].map(a => (
                <Link key={a.to} to={a.to}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-surface-800 transition-colors text-sm text-zinc-400 hover:text-zinc-100">
                  <span>{a.icon}</span>
                  <span>{a.label}</span>
                  <span className="ml-auto text-zinc-700">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {swapTarget && (
        <SwapRequestModal
          targetUser={swapTarget}
          onClose={() => setSwapTarget(null)}
          onSuccess={() => { setSwapTarget(null); toast.success('Swap request sent! 🎉') }}
        />
      )}
    </div>
  )
}
