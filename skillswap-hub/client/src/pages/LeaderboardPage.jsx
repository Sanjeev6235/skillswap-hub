import { useEffect, useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchLeaderboard } from '../store/leaderboardSlice'

const RANK_COLOR = { 1: 'text-yellow-400', 2: 'text-zinc-300', 3: 'text-amber-500' }
const RANK_BG    = {
  1: 'bg-yellow-500/10 border-yellow-500/30',
  2: 'bg-zinc-400/10  border-zinc-400/30',
  3: 'bg-amber-500/10 border-amber-500/30',
}
const RANK_EMOJI = { 1: '👑', 2: '🥈', 3: '🥉' }

const SKILL_FILTERS = [
  'All', 'React', 'Python', 'Node.js', 'Figma', 'Machine Learning',
  'DevOps', 'Flutter', 'Java', 'TypeScript', 'Data Science',
]

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl border border-zinc-800 animate-pulse">
      <div className="w-8 h-6 bg-zinc-800 rounded" />
      <div className="w-10 h-10 rounded-xl bg-zinc-800 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-zinc-800 rounded w-32" />
        <div className="h-2 bg-zinc-800 rounded w-24" />
      </div>
      <div className="text-right space-y-2">
        <div className="h-3 bg-zinc-800 rounded w-20" />
        <div className="h-2 bg-zinc-800 rounded w-12" />
      </div>
    </div>
  )
}

function PodiumCard({ user, position }) {
  const heights  = { 1: 'h-28', 2: 'h-20', 3: 'h-16' }
  const sizes    = { 1: 'w-20 h-20 text-2xl', 2: 'w-16 h-16 text-xl', 3: 'w-16 h-16 text-xl' }
  const grads    = { 1: 'from-yellow-400 to-yellow-600', 2: 'from-zinc-400 to-zinc-600', 3: 'from-amber-500 to-amber-700' }

  if (!user) return (
    <div className="flex flex-col items-center gap-2">
      <div className="w-12 h-12 rounded-xl bg-zinc-800 animate-pulse" />
      <div className={`w-20 ${heights[position]} bg-zinc-800/30 border border-zinc-700 rounded-t-2xl`} />
    </div>
  )

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-3xl">{RANK_EMOJI[position]}</div>
      <div className={`${sizes[position]} rounded-2xl bg-gradient-to-br ${grads[position]} flex items-center justify-center font-bold text-zinc-900 shadow-lg overflow-hidden`}>
        {user.avatar
          ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
          : user.name?.[0]?.toUpperCase()
        }
      </div>
      <div className="text-center">
        <p className="font-semibold text-sm">{user.name?.split(' ')[0]}</p>
        <p className={`text-xs font-semibold ${RANK_COLOR[position]}`}>{user.xp?.toLocaleString()} XP</p>
      </div>
      <div className={`w-20 ${heights[position]} border rounded-t-2xl flex items-end justify-center pb-2 ${RANK_BG[position]}`}>
        <span className={`font-black text-2xl ${RANK_COLOR[position]}`}>{position}</span>
      </div>
    </div>
  )
}

export default function LeaderboardPage() {
  const dispatch = useDispatch()
  const { users, pagination, loading, error } = useSelector(s => s.leaderboard)

  const [filter, setFilter] = useState('xp')
  const [search, setSearch] = useState('')
  const [skill,  setSkill]  = useState('All')
  const [page,   setPage]   = useState(1)
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(() => {
    dispatch(fetchLeaderboard({ page, limit: 20, search: debouncedSearch, skill: skill === 'All' ? '' : skill }))
  }, [dispatch, page, debouncedSearch, skill])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [debouncedSearch, skill])

  const sorted = [...users].sort((a, b) => {
    if (filter === 'rating') return b.rating - a.rating
    if (filter === 'swaps')  return b.totalSwaps - a.totalSwaps
    return b.xp - a.xp
  })

  const top3 = page === 1 ? sorted.slice(0, 3) : []
  const rest = page === 1 ? sorted.slice(3)     : sorted

  const statValue = (u) => {
    if (filter === 'rating') return u.rating ? `${u.rating.toFixed(1)} ⭐` : '—'
    if (filter === 'swaps')  return `${u.totalSwaps} swaps`
    return `${u.xp?.toLocaleString()} XP`
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold">Leaderboard 🏆</h1>
        <p className="text-zinc-400 dark:text-zinc-400 mt-1 text-sm">
          {pagination.total > 0 ? `${pagination.total} members ranked live` : 'Top skill exchangers on the platform'}
        </p>
      </div>

      {/* Sort tabs */}
      <div className="flex gap-2 mb-5 justify-center flex-wrap">
        {[['xp', '⭐ XP'], ['rating', '🌟 Rating'], ['swaps', '🤝 Swaps']].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)} className={`nav-tab ${filter === val ? 'active' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Search + skill filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Search by name or skill…" value={search}
            onChange={e => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select value={skill} onChange={e => setSkill(e.target.value)} className="select sm:w-44">
          {SKILL_FILTERS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="card border-red-500/30 p-4 text-red-400 text-sm text-center mb-6">
          {error} — <button onClick={load} className="underline font-medium">Retry</button>
        </div>
      )}

      {/* Podium */}
      {page === 1 && !loading && top3.length === 3 && (
        <div className="flex items-end justify-center gap-4 sm:gap-8 mb-10">
          <PodiumCard user={top3[1]} position={2} />
          <PodiumCard user={top3[0]} position={1} />
          <PodiumCard user={top3[2]} position={3} />
        </div>
      )}

      {/* Skeleton */}
      {loading && <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}</div>}

      {/* Empty state */}
      {!loading && !error && sorted.length === 0 && (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">🏅</div>
          <h3 className="font-display font-bold text-lg mb-2">No results found</h3>
          <p className="text-zinc-400 text-sm">
            {search || skill !== 'All' ? 'Try a different search or skill filter.' : 'Register and start swapping to appear here!'}
          </p>
        </div>
      )}

      {/* Rows 4+ */}
      {!loading && rest.length > 0 && (
        <div className="space-y-2">
          {rest.map((user) => {
            const r = user.rank
            return (
              <div key={user._id}
                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer ${
                  r <= 3 ? (RANK_BG[r] || 'card') : 'card hover:border-zinc-700'
                }`}>
                <div className={`font-display text-xl font-black w-8 text-center flex-shrink-0 ${RANK_COLOR[r] || 'text-zinc-500'}`}>
                  {r}
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-bold text-zinc-900 flex-shrink-0 overflow-hidden">
                  {user.avatar
                    ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    : user.name?.[0]?.toUpperCase()
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">{user.name}</p>
                    {r <= 3 && <span className="text-sm">{RANK_EMOJI[r]}</span>}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {user.skills?.slice(0, 2).map(s => (
                      <span key={s} className="skill-tag-offer text-xs py-0.5 px-2">{s}</span>
                    ))}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`font-display font-bold text-sm ${r <= 3 ? (RANK_COLOR[r] || 'text-yellow-400') : 'text-zinc-200'}`}>
                    {statValue(user)}
                  </p>
                  <p className="text-xs text-zinc-500">Level {user.level}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-8">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="btn-secondary px-4 py-2 text-sm disabled:opacity-40">← Prev</button>
          <span className="text-zinc-400 text-sm">Page {page} / {pagination.pages}</span>
          <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}
            className="btn-secondary px-4 py-2 text-sm disabled:opacity-40">Next →</button>
        </div>
      )}

      <div className="card-gradient p-5 mt-10 text-center rounded-2xl">
        <div className="text-3xl mb-2">⚡</div>
        <h3 className="font-display font-bold mb-1">Earn More XP</h3>
        <p className="text-zinc-400 text-sm mb-3">Complete skill swaps and sessions to earn XP and climb the ranks!</p>
        <a href="/explore" className="btn-gold text-sm">Find a Swap Partner</a>
      </div>
    </div>
  )
}
