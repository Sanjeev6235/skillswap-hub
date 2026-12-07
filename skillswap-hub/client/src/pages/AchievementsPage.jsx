import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../services/api'
import { BADGES } from '../utils/badges'

const LEVELS = [
  { level: 1,  title: 'Beginner',     xpRequired: 0,    color: 'text-zinc-400',   bg: 'bg-zinc-500/20',   emoji: '🌱' },
  { level: 2,  title: 'Learner',      xpRequired: 100,  color: 'text-blue-400',   bg: 'bg-blue-500/20',   emoji: '📚' },
  { level: 3,  title: 'Practitioner', xpRequired: 300,  color: 'text-brand-400',  bg: 'bg-brand-500/20',  emoji: '⚡' },
  { level: 4,  title: 'Expert',       xpRequired: 600,  color: 'text-accent-400', bg: 'bg-accent-500/20', emoji: '💎' },
  { level: 5,  title: 'Master',       xpRequired: 1000, color: 'text-gold-400',   bg: 'bg-yellow-500/20', emoji: '👑' },
  { level: 6,  title: 'Veteran',      xpRequired: 1500, color: 'text-orange-400', bg: 'bg-orange-500/20', emoji: '🔱' },
  { level: 7,  title: 'Champion',     xpRequired: 2200, color: 'text-purple-400', bg: 'bg-purple-500/20', emoji: '🏅' },
  { level: 8,  title: 'Legend',       xpRequired: 3000, color: 'text-pink-400',   bg: 'bg-pink-500/20',   emoji: '🌟' },
  { level: 9,  title: 'Mythic',       xpRequired: 4000, color: 'text-red-400',    bg: 'bg-red-500/20',    emoji: '🔥' },
  { level: 10, title: 'Godlike',      xpRequired: 5500, color: 'text-yellow-300', bg: 'bg-yellow-400/20', emoji: '⚡' },
]

export default function AchievementsPage() {
  const { user } = useSelector(s => s.auth)
  const [filter, setFilter] = useState('all')
  const [xpData, setXpData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/users/xp-history')
      .then(r => setXpData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  // Use real XP from DB (from API or Redux user)
  const xp = xpData?.xp ?? user?.xp ?? 0
  const level = xpData?.level ?? user?.level ?? 1
  const earnedBadges = new Set(xpData?.badges || user?.badges || [])

  const currentLevel = LEVELS.filter(l => xp >= l.xpRequired).pop() || LEVELS[0]
  const nextLevel = LEVELS.find(l => l.xpRequired > xp)
  const xpToNext = nextLevel ? nextLevel.xpRequired - xp : 0
  const xpProgress = nextLevel
    ? ((xp - currentLevel.xpRequired) / (nextLevel.xpRequired - currentLevel.xpRequired)) * 100
    : 100

  const categories = ['all', 'social', 'quality', 'teaching', 'learning', 'skill', 'community', 'special', 'profile']
  const filtered = filter === 'all' ? BADGES : BADGES.filter(b => b.category === filter)

  const XP_REASON_LABELS = {
    register: '🎉 Account created',
    profile_complete: '✨ Profile completed',
    skill_added: '🎯 Skill added',
    swap_sent: '📤 Swap request sent',
    swap_accepted: '🤝 Swap accepted',
    swap_completed: '✅ Swap completed',
    session_completed: '📅 Session completed',
    profile_viewed: '👁️ Profile viewed',
    daily_login: '🔑 Daily login',
    review_given: '⭐ Review given',
    achievement: '🏆 Achievement unlocked',
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display text-3xl font-bold">Achievements 🎖️</h1>
        <p className="text-zinc-400 mt-1">Track your progress and earn badges</p>
      </div>

      {/* Level Card */}
      <div className="card-gradient p-6 mb-8 animate-slide-up">
        {loading ? (
          <div className="flex items-center gap-6 animate-pulse">
            <div className="skeleton w-20 h-20 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-40 rounded" />
              <div className="skeleton h-3 w-64 rounded" />
              <div className="skeleton h-3 w-full rounded-full" />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-6">
            <div className={`w-20 h-20 rounded-2xl ${currentLevel.bg} flex items-center justify-center flex-shrink-0`}>
              <span className="text-4xl">{currentLevel.emoji}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h2 className={`font-display text-2xl font-bold ${currentLevel.color}`}>
                  Level {level} · {currentLevel.title}
                </h2>
              </div>
              <p className="text-zinc-400 text-sm mb-3">
                {xp.toLocaleString()} XP total
                {nextLevel && ` · ${xpToNext} XP to ${nextLevel.title}`}
              </p>
              <div className="max-w-md">
                <div className="xp-bar">
                  <div className="xp-fill transition-all duration-1000" style={{ width: `${Math.min(100, xpProgress)}%` }} />
                </div>
                {nextLevel && (
                  <div className="flex justify-between text-xs text-zinc-600 mt-1">
                    <span>{currentLevel.xpRequired} XP</span>
                    <span>{nextLevel.xpRequired} XP</span>
                  </div>
                )}
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-3xl font-black text-zinc-100">{xp.toLocaleString()}</div>
              <div className="text-xs text-zinc-500">Total XP</div>
              <div className="text-xs text-zinc-600 mt-1">{earnedBadges.size} badges earned</div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Badges */}
        <div className="lg:col-span-2">
          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            {categories.map(cat => (
              <button key={cat} onClick={() => setFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize
                  ${filter === cat ? 'bg-brand-500 text-zinc-900' : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map((badge, i) => {
              const isEarned = earnedBadges.has(badge.id)
              return (
                <div key={badge.id}
                  className={`card p-4 text-center transition-all animate-slide-up
                    ${isEarned
                      ? 'border-brand-500/30 bg-brand-500/5'
                      : 'opacity-50 grayscale'
                    }`}
                  style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="text-3xl mb-2">{badge.icon}</div>
                  <p className={`font-semibold text-sm mb-1 ${isEarned ? 'text-zinc-100' : 'text-zinc-500'}`}>
                    {badge.name}
                  </p>
                  <p className="text-xs text-zinc-600 mb-2">{badge.desc}</p>
                  <span className={`text-xs font-bold ${isEarned ? 'text-yellow-400' : 'text-zinc-600'}`}>
                    {isEarned ? `+${badge.xp} XP ✓` : `${badge.xp} XP`}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* XP History */}
        <div className="card p-5">
          <h3 className="font-display font-semibold mb-4">XP History</h3>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="skeleton w-8 h-8 rounded-full" />
                  <div className="flex-1"><div className="skeleton h-3 w-24 mb-1" /><div className="skeleton h-2 w-16" /></div>
                  <div className="skeleton h-4 w-12" />
                </div>
              ))}
            </div>
          ) : xpData?.xpHistory?.length ? (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {xpData.xpHistory.map((entry, i) => (
                <div key={i} className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-surface-800 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{XP_REASON_LABELS[entry.reason]?.split(' ')[0] || '⭐'}</span>
                    <div>
                      <p className="text-xs font-medium text-zinc-300">
                        {XP_REASON_LABELS[entry.reason]?.slice(2) || entry.reason.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-zinc-600">
                        {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-yellow-400 flex-shrink-0">+{entry.amount}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="text-3xl mb-2">⭐</div>
              <p className="text-zinc-500 text-sm">No XP history yet.</p>
              <p className="text-zinc-600 text-xs mt-1">Complete your profile and start swapping!</p>
            </div>
          )}

          {/* All Levels Reference */}
          <div className="mt-6 pt-4 border-t border-zinc-800">
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Level Roadmap</p>
            <div className="space-y-1.5">
              {LEVELS.map(l => (
                <div key={l.level}
                  className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs
                    ${l.level === level ? 'bg-brand-500/10 border border-brand-500/20' : ''}`}>
                  <span>{l.emoji}</span>
                  <span className={l.level <= level ? l.color : 'text-zinc-700'}>Lv{l.level}</span>
                  <span className={l.level <= level ? 'text-zinc-400' : 'text-zinc-700'}>{l.title}</span>
                  <span className="ml-auto text-zinc-600">{l.xpRequired.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
