import { useSelector } from 'react-redux'
import { xpProgress } from '../utils/xp'
import { toUrl } from '../utils/url'
import { BADGES } from '../utils/badges'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import api, { errMsg } from '../services/api'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user } = useSelector(state => state.auth)
  const navigate = useNavigate()
  const [analyzing, setAnalyzing] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')

  const xp = user?.xp || 0
  const { level, pct: xpPct, toNext, next } = xpProgress(xp)
  const earned = new Set(user?.badges || [])

  const profileComplete = Math.min(100, Math.round([
    user?.name, user?.bio, user?.profilePic,
    user?.skillsOffered?.length > 0, user?.skillsWanted?.length > 0,
    user?.location, user?.experienceLevel
  ].filter(Boolean).length / 7 * 100))

  const handleAIAnalyze = async () => {
    setAnalyzing(true)
    try {
      const { data } = await api.get('/ai/analyze')
      setAiSuggestions(data)
    } catch (err) {
      toast.error(errMsg(err, 'Analysis failed'))
    } finally {
      setAnalyzing(false)
    }
  }

  const Stars = ({ rating }) => (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(s => (
        <span key={s} className={`text-lg ${s <= Math.round(rating) ? 'text-gold-400' : 'text-zinc-700'}`}>★</span>
      ))}
    </div>
  )

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <h1 className="font-display text-3xl font-bold">My Profile</h1>
        <button onClick={() => navigate('/profile/edit')} className="btn-primary">Edit Profile</button>
      </div>

      {/* Profile Card */}
      <div className="card overflow-hidden mb-6 animate-slide-up">
        <div className="h-28 bg-gradient-to-br from-brand-500/20 via-accent-500/15 to-brand-500/10 relative">
          <div className="absolute inset-0 overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="absolute rounded-full bg-white/5"
                style={{ width: `${40 + i * 20}px`, height: `${40 + i * 20}px`, top: `${(i * 37) % 80}%`, left: `${i * 18}%` }} />
            ))}
          </div>
        </div>

        <div className="px-6 pb-6 -mt-10 relative">
          <div className="flex items-end justify-between mb-4">
            <div className="relative">
              {user?.profilePic ? (
                <img src={user.profilePic} className="w-20 h-20 avatar ring-4 ring-surface-900" alt="" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-2xl font-bold text-zinc-900 ring-4 ring-surface-900">
                  {user?.name?.[0]?.toUpperCase()}
                </div>
              )}
              <span className="dot-online" />
            </div>
            <div className="flex gap-2">
              {user?.github && <a href={toUrl(user.github)} target="_blank" rel="noopener noreferrer" className="btn-icon">🐙</a>}
              {user?.linkedin && <a href={toUrl(user.linkedin)} target="_blank" rel="noopener noreferrer" className="btn-icon">💼</a>}
              {user?.website && <a href={toUrl(user.website)} target="_blank" rel="noopener noreferrer" className="btn-icon">🌐</a>}
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-display text-2xl font-bold">{user?.name}</h2>
                {user?.isVerified && <span className="text-blue-400 text-sm" title="Verified">✓</span>}
                {user?.rating >= 4.8 && <span className="badge-gold badge text-xs">🏆 Top Rated</span>}
              </div>
              <p className="text-zinc-400 text-sm mb-2">{user?.experienceLevel} · Level {level}</p>
              {user?.location && <p className="text-zinc-500 text-sm">📍 {user.location}</p>}
              {user?.rating > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  <Stars rating={user.rating} />
                  <span className="text-zinc-400 text-sm">{user.rating} ({user.ratingCount} reviews)</span>
                </div>
              )}
            </div>

            {/* XP / Level */}
            <div className="min-w-[180px]">
              <div className="flex justify-between text-xs text-zinc-500 mb-1">
                <span>Level {level} · {xp} XP</span>
                <span>{next == null ? 'Max' : `Lv ${level + 1}`}</span>
              </div>
              <div className="xp-bar mb-1">
                <div className="xp-fill" style={{ width: `${xpPct}%` }} />
              </div>
              <p className="text-xs text-zinc-600">{next == null ? 'Max level reached 🎉' : `${toNext} XP to next level`}</p>
            </div>
          </div>

          {user?.bio && <p className="text-zinc-300 mt-4 leading-relaxed">{user.bio}</p>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {['overview', 'skills', 'badges', 'ai-analysis'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`nav-tab capitalize text-sm ${activeTab === tab ? 'active' : ''}`}>
            {tab === 'ai-analysis' ? '🤖 AI Analysis' : tab}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-fade-in">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Skills Offered', value: user?.skillsOffered?.length || 0, icon: '🎓' },
              { label: 'Skills Wanted', value: user?.skillsWanted?.length || 0, icon: '📚' },
              { label: 'Bookmarks', value: user?.bookmarks?.length || 0, icon: '🔖' },
            ].map(s => (
              <div key={s.label} className="stat-card text-center">
                <span className="text-2xl mx-auto">{s.icon}</span>
                <div className="stat-value text-2xl text-center">{s.value}</div>
                <div className="stat-label text-center">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Profile completeness */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-sm">Profile Completeness</h3>
              <span className={`font-bold text-sm ${profileComplete >= 80 ? 'text-brand-400' : profileComplete >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                {profileComplete}%
              </span>
            </div>
            <div className="progress-bar mb-3">
              <div className={`progress-fill ${profileComplete >= 80 ? 'bg-brand-500' : profileComplete >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                style={{ width: `${profileComplete}%` }} />
            </div>
            {profileComplete < 100 && (
              <div className="flex flex-wrap gap-2">
                {!user?.bio && <span className="badge bg-yellow-500/15 text-yellow-400 text-xs">+ Bio</span>}
                {!user?.profilePic && <span className="badge bg-yellow-500/15 text-yellow-400 text-xs">+ Photo</span>}
                {!user?.location && <span className="badge bg-yellow-500/15 text-yellow-400 text-xs">+ Location</span>}
                {!user?.github && <span className="badge bg-yellow-500/15 text-yellow-400 text-xs">+ GitHub</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SKILLS TAB */}
      {activeTab === 'skills' && (
        <div className="space-y-5 animate-fade-in">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold">Skills I Offer 🎓</h3>
              <span className="badge badge-accepted">{user?.skillsOffered?.length || 0}</span>
            </div>
            {user?.skillsOffered?.length ? (
              <div className="flex flex-wrap gap-2">
                {user.skillsOffered.map(s => (
                  <span key={s} className="skill-tag-offer px-4 py-2 text-sm">{s}</span>
                ))}
              </div>
            ) : (
              <p className="text-zinc-500 text-sm">No skills added yet. <button onClick={() => navigate('/profile/edit')} className="text-brand-400 hover:text-brand-300">Add skills →</button></p>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold">Skills I Want to Learn 📚</h3>
              <span className="badge badge-expert">{user?.skillsWanted?.length || 0}</span>
            </div>
            {user?.skillsWanted?.length ? (
              <div className="flex flex-wrap gap-2">
                {user.skillsWanted.map(s => (
                  <span key={s} className="skill-tag-want px-4 py-2 text-sm">{s}</span>
                ))}
              </div>
            ) : (
              <p className="text-zinc-500 text-sm">No skills added yet. <button onClick={() => navigate('/profile/edit')} className="text-brand-400 hover:text-brand-300">Add skills →</button></p>
            )}
          </div>
        </div>
      )}

      {/* BADGES TAB */}
      {activeTab === 'badges' && (
        <div className="animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
            {BADGES.map(badge => {
              const has = earned.has(badge.id)
              return (
                <div key={badge.id} className={`achievement-badge ${has ? 'earned' : 'opacity-40 grayscale'}`}>
                  <div className="w-12 h-12 rounded-xl bg-gold-500/20 flex items-center justify-center text-2xl">{badge.icon}</div>
                  <p className="text-xs font-semibold">{badge.name}</p>
                  {has ? <span className="badge-gold badge text-xs">Earned</span> : <span className="text-xs text-zinc-600">Locked</span>}
                </div>
              )
            })}
          </div>
          <button onClick={() => navigate('/achievements')} className="btn-ghost text-brand-400 text-sm">
            View all achievements →
          </button>
        </div>
      )}

      {/* AI ANALYSIS TAB */}
      {activeTab === 'ai-analysis' && (
        <div className="animate-fade-in space-y-4">
          {!aiSuggestions ? (
            <div className="card p-8 text-center">
              <div className="text-5xl mb-4">🤖</div>
              <h3 className="font-display font-bold text-xl mb-2">AI Profile Analyzer</h3>
              <p className="text-zinc-400 text-sm mb-6 max-w-sm mx-auto">
                Get personalized suggestions to improve your profile, discover skills to add, and boost your visibility.
              </p>
              <button onClick={handleAIAnalyze} disabled={analyzing} className="btn-accent">
                {analyzing ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Analyzing...
                  </span>
                ) : '✨ Analyze My Profile'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold">Profile Analysis</h3>
                <button onClick={() => setAiSuggestions(null)} className="btn-ghost text-xs text-zinc-500">Re-analyze</button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[['Completeness', aiSuggestions.scores.completeness], ['Portfolio', aiSuggestions.scores.portfolio], ['Visibility', aiSuggestions.scores.visibility]].map(([l, v]) => (
                  <div key={l} className="stat-card text-center">
                    <div className="stat-value text-xl text-brand-400">{v}%</div>
                    <div className="stat-label text-xs">{l}</div>
                  </div>
                ))}
              </div>
              {aiSuggestions.aiSummary && (
                <div className="card-gradient p-4 text-sm text-zinc-300 leading-relaxed">🤖 {aiSuggestions.aiSummary}</div>
              )}
              {aiSuggestions.suggestions.map((sg, i) => (
                <div key={i} className="card p-4 flex items-start gap-3 animate-slide-up" style={{ animationDelay: `${i * 80}ms` }}>
                  <span className="text-2xl flex-shrink-0">{sg.icon}</span>
                  <p className="text-sm text-zinc-300 leading-relaxed">{sg.text}</p>
                </div>
              ))}
              <button onClick={() => navigate('/profile/edit')} className="btn-primary w-full">Improve my profile →</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
