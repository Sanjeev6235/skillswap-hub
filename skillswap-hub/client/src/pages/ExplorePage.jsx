import { useEffect, useState, useCallback, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { patchUser } from '../store/authSlice'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api, { errMsg } from '../services/api'
import SwapRequestModal from '../components/swap/SwapRequestModal'
import toast from 'react-hot-toast'

const LEVELS = ['', 'Beginner', 'Intermediate', 'Expert']
const AVAILABILITIES = ['', 'Online', 'Offline', 'Flexible']
const SKILL_CATEGORIES = ['', 'Tech', 'Design', 'Business', 'Creative', 'Language', 'Music', 'Science']
const MIN_RATINGS = ['', '4.0', '4.5', '4.8']

const SkeletonCard = () => (
  <div className="card p-5">
    <div className="flex items-center gap-3 mb-3">
      <div className="skeleton w-14 h-14 rounded-2xl" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-4 w-28 rounded" />
        <div className="skeleton h-3 w-20 rounded" />
      </div>
    </div>
    <div className="space-y-2 mb-3">
      <div className="skeleton h-3 w-full rounded" />
      <div className="skeleton h-3 w-4/5 rounded" />
    </div>
    <div className="flex gap-2">
      <div className="skeleton h-6 w-16 rounded-full" />
      <div className="skeleton h-6 w-20 rounded-full" />
    </div>
  </div>
)

function UserCardGrid({ u, i, onlineUsers, bookmarked, onBookmark, onSwap, onChat, onView }) {
  return (
    <div className="card-hover p-5 group animate-slide-up" style={{ animationDelay: `${(i % 12) * 40}ms` }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            {u.profilePic ? (
              <img src={u.profilePic} className="w-12 h-12 avatar" alt="" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-bold text-zinc-900 text-lg">
                {u.name?.[0]}
              </div>
            )}
            {onlineUsers?.includes(u._id) ? <span className="dot-online" /> : <span className="dot-offline" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-display font-semibold text-sm truncate">{u.name}</p>
              {u.rating >= 4.8 && <span className="text-xs">🏆</span>}
            </div>
            <p className="text-zinc-500 text-xs">{u.experienceLevel}</p>
            {u.rating > 0 && (
              <div className="flex items-center gap-1 mt-0.5">
                {[1,2,3,4,5].map(s => (
                  <span key={s} className={`text-xs ${s <= Math.round(u.rating) ? 'text-gold-400' : 'text-zinc-700'}`}>★</span>
                ))}
                <span className="text-zinc-500 text-xs ml-1">({u.ratingCount})</span>
              </div>
            )}
          </div>
        </div>
        <button onClick={() => onBookmark(u._id)} aria-label="Bookmark"
          className={`btn-icon flex-shrink-0 transition-all ${bookmarked ? 'text-brand-400 bg-brand-500/10 border-brand-500/30' : 'grayscale opacity-60'}`}>🔖</button>
      </div>

      {/* Bio */}
      {u.bio && <p className="text-zinc-400 text-xs truncate-2 mb-3 leading-relaxed">{u.bio}</p>}

      {/* Location & availability */}
      <div className="flex items-center gap-3 mb-3 text-xs text-zinc-500">
        {u.location && <span>📍 {u.location}</span>}
        <span className={`ml-auto px-2 py-0.5 rounded-full text-xs ${
          u.availability === 'Online' ? 'bg-brand-500/15 text-brand-400' :
          u.availability === 'Offline' ? 'bg-zinc-500/15 text-zinc-400' :
          'bg-accent-500/15 text-accent-400'
        }`}>{u.availability || 'Flexible'}</span>
      </div>

      {/* Skills */}
      <div className="space-y-2 mb-4">
        <div>
          <p className="text-xs text-zinc-600 mb-1">Offers</p>
          <div className="flex flex-wrap gap-1">
            {u.skillsOffered?.slice(0, 3).map(s => <span key={s} className="skill-tag-offer">{s}</span>)}
            {u.skillsOffered?.length > 3 && <span className="skill-tag bg-surface-700 text-zinc-500">+{u.skillsOffered.length - 3}</span>}
          </div>
        </div>
        <div>
          <p className="text-xs text-zinc-600 mb-1">Wants</p>
          <div className="flex flex-wrap gap-1">
            {u.skillsWanted?.slice(0, 3).map(s => <span key={s} className="skill-tag-want">{s}</span>)}
            {u.skillsWanted?.length > 3 && <span className="skill-tag bg-surface-700 text-zinc-500">+{u.skillsWanted.length - 3}</span>}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button onClick={() => onSwap(u)} className="btn-primary text-xs py-1.5 flex-1">🤝 Request Swap</button>
        <button onClick={() => onChat(u._id)} className="btn-secondary text-xs py-1.5 px-3">💬</button>
        <button onClick={() => onView(u._id)} className="btn-secondary text-xs py-1.5 px-3">→</button>
      </div>
    </div>
  )
}

export default function ExplorePage() {
  const { user } = useSelector(s => s.auth)
  const { onlineUsers } = useSelector(s => s.chat)
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [searchParams] = useSearchParams()

  const [allUsers, setAllUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState(searchParams.get('skill') || '')
  const [level, setLevel] = useState('')
  const [availability, setAvailability] = useState('')
  const [minRating, setMinRating] = useState('')
  const [onlineOnly, setOnlineOnly] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [swapTarget, setSwapTarget] = useState(null)
  const bookmarked = useMemo(() => new Set((user?.bookmarks || []).map(String)), [user?.bookmarks])
  const [view, setView] = useState('grid')
  const [page, setPage] = useState(1)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('q', search)
      if (level) params.set('level', level)
      if (availability) params.set('availability', availability)
      if (minRating) params.set('minRating', minRating)
      const { data } = await api.get(`/users/search?${params}`)
      setAllUsers(data)
      setPage(1)
    } catch (err) {
      toast.error(errMsg(err, 'Failed to load users'))
    } finally {
      setLoading(false)
    }
  }, [search, level, availability, minRating])

  // "Online only" is applied locally so presence changes never trigger a refetch
  const users = useMemo(
    () => (onlineOnly ? allUsers.filter(u => onlineUsers?.includes(u._id)) : allUsers),
    [allUsers, onlineOnly, onlineUsers]
  )

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 400)
    return () => clearTimeout(timer)
  }, [fetchUsers])

  const toggleBookmark = async (userId) => {
    try {
      const { data } = await api.post(`/users/bookmark/${userId}`)
      dispatch(patchUser({ bookmarks: data.bookmarks }))
      toast.success(data.bookmarked ? 'Bookmarked! 🔖' : 'Removed from bookmarks')
    } catch (err) { toast.error(errMsg(err, 'Failed to update bookmark')) }
  }

  const activeFilters = [level, availability, minRating, onlineOnly].filter(Boolean).length
  const displayed = users.slice(0, page * 12)

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 animate-fade-in">
        <h1 className="font-display text-3xl font-bold">Explore Mentors 🔍</h1>
        <p className="text-zinc-400 mt-1">Find the perfect skill exchange partner</p>
      </div>

      {/* Search bar */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, skill (e.g. React, Python, Figma)..."
            className="input pl-10 text-sm"
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">✕</button>
          )}
        </div>
        <button onClick={() => setShowFilters(!showFilters)}
          className={`btn-secondary gap-2 flex-shrink-0 ${activeFilters > 0 ? 'border-brand-500/50 text-brand-400' : ''}`}>
          <span>⚙️</span>
          Filters
          {activeFilters > 0 && (
            <span className="w-5 h-5 bg-brand-500 text-zinc-900 rounded-full text-xs font-bold flex items-center justify-center">
              {activeFilters}
            </span>
          )}
        </button>
        <div className="flex gap-1">
          <button onClick={() => setView('grid')} className={`btn-icon ${view === 'grid' ? 'bg-surface-700 text-zinc-100' : ''}`}>⊞</button>
          <button onClick={() => setView('list')} className={`btn-icon ${view === 'list' ? 'bg-surface-700 text-zinc-100' : ''}`}>☰</button>
        </div>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="card p-5 mb-5 animate-slide-up">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="text-xs text-zinc-400 mb-1.5 block">Experience Level</label>
              <select value={level} onChange={e => setLevel(e.target.value)} className="select text-sm">
                {LEVELS.map(l => <option key={l} value={l}>{l || 'Any Level'}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1.5 block">Availability</label>
              <select value={availability} onChange={e => setAvailability(e.target.value)} className="select text-sm">
                {AVAILABILITIES.map(a => <option key={a} value={a}>{a || 'Any'}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1.5 block">Min Rating</label>
              <select value={minRating} onChange={e => setMinRating(e.target.value)} className="select text-sm">
                {MIN_RATINGS.map(r => <option key={r} value={r}>{r ? `${r}+ ⭐` : 'Any Rating'}</option>)}
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <div onClick={() => setOnlineOnly(!onlineOnly)}
                  className={`w-10 h-5 rounded-full transition-colors duration-300 flex items-center px-0.5 ${onlineOnly ? 'bg-brand-500' : 'bg-zinc-700'}`}>
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${onlineOnly ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
                <span className="text-sm text-zinc-300">Online only</span>
              </label>
            </div>
          </div>
          {activeFilters > 0 && (
            <button onClick={() => { setLevel(''); setAvailability(''); setMinRating(''); setOnlineOnly(false) }}
              className="text-xs text-red-400 hover:text-red-300 transition-colors">
              ✕ Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-zinc-500">
          {loading ? 'Searching...' : `${users.length} mentor${users.length !== 1 ? 's' : ''} found`}
        </p>
        {users.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {[...new Set(users.flatMap(u => u.skillsOffered || []))].slice(0, 5).map(skill => (
              <button key={skill} onClick={() => setSearch(skill)}
                className="filter-chip whitespace-nowrap text-xs">{skill}</button>
            ))}
          </div>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className={`grid gap-4 ${view === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : users.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">🤷</div>
          <h3 className="font-display text-xl font-semibold mb-2">No users found</h3>
          <p className="text-zinc-500 mb-4">Try different keywords or reset the filters</p>
          <button onClick={() => { setSearch(''); setLevel(''); setAvailability(''); setMinRating('') }}
            className="btn-primary">Reset Search</button>
        </div>
      ) : (
        <>
          <div className={`grid gap-4 ${view === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 max-w-2xl'}`}>
            {displayed.map((u, i) => (
              view === 'grid'
                ? <UserCardGrid key={u._id} u={u} i={i} onlineUsers={onlineUsers} bookmarked={bookmarked.has(u._id)}
                    onBookmark={toggleBookmark} onSwap={setSwapTarget} onChat={(id) => navigate(`/chat/${id}`)} onView={(id) => navigate(`/users/${id}`)} />
                : (
                  <div key={u._id} className="card-hover p-4 flex items-center gap-4 animate-slide-up" style={{ animationDelay: `${(i % 12) * 40}ms` }}>
                    <div className="relative flex-shrink-0">
                      {u.profilePic ? <img src={u.profilePic} className="w-12 h-12 avatar" alt="" /> :
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-bold text-zinc-900 text-lg">{u.name?.[0]}</div>}
                      {onlineUsers?.includes(u._id) ? <span className="dot-online" /> : <span className="dot-offline" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold text-sm">{u.name}</p>
                      <p className="text-zinc-500 text-xs">{u.experienceLevel} {u.rating > 0 && `· ⭐ ${Number(u.rating).toFixed(1)}`}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {u.skillsOffered?.slice(0, 4).map(s => <span key={s} className="skill-tag-offer">{s}</span>)}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => setSwapTarget(u)} className="btn-primary text-xs py-1.5 px-3">Swap</button>
                      <button onClick={() => navigate(`/users/${u._id}`)} className="btn-secondary text-xs py-1.5 px-3">View</button>
                    </div>
                  </div>
                )
            ))}
          </div>
          {displayed.length < users.length && (
            <div className="text-center mt-8">
              <button onClick={() => setPage(p => p + 1)} className="btn-secondary">
                Load more ({users.length - displayed.length} remaining)
              </button>
            </div>
          )}
        </>
      )}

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
