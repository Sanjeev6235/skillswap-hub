import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { format, addMinutes, isFuture } from 'date-fns'
import toast from 'react-hot-toast'
import api, { errMsg } from '../services/api'

const TIME_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '19:00', '20:00']

function SkeletonSession() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="flex items-center gap-3 mb-3">
        <div className="skeleton w-10 h-10 rounded-full" />
        <div className="flex-1"><div className="skeleton h-4 w-32 mb-1" /><div className="skeleton h-3 w-20" /></div>
        <div className="skeleton h-6 w-20 rounded-full" />
      </div>
      <div className="skeleton h-3 w-full mb-2" /><div className="skeleton h-3 w-2/3" />
    </div>
  )
}

const StatusBadge = ({ status }) => {
  const map = {
    upcoming: 'badge-accepted',
    completed: 'bg-zinc-500/15 text-zinc-400',
    cancelled: 'badge-rejected',
    'in-progress': 'bg-blue-500/15 text-blue-400',
    pending: 'bg-yellow-500/15 text-yellow-400',
  }
  return <span className={`badge ${map[status] || 'badge'}`}>{status}</span>
}

export default function SessionsPage() {
  const { user } = useSelector(s => s.auth)
  const [searchParams, setSearchParams] = useSearchParams()
  const [partners, setPartners] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('upcoming')
  const [showBook, setShowBook] = useState(false)

  // Booking form state
  const [mentorId, setMentorId] = useState('')
  const [skill, setSkill] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSlot, setSelectedSlot] = useState('')
  const [duration, setDuration] = useState(60)
  const [sessionType, setSessionType] = useState('video')
  const [notes, setNotes] = useState('')
  const [booking, setBooking] = useState(false)

  const loadSessions = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/sessions')
      setSessions(data)
    } catch {
      toast.error('Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadSessions() }, [])

  // Mentor choices: people you have an accepted/completed swap with (+ ?mentor=<id> from a profile page)
  useEffect(() => {
    const loadPartners = async () => {
      try {
        const { data } = await api.get('/swaps')
        const map = new Map()
        data.filter(s => ['accepted', 'completed'].includes(s.status)).forEach(s => {
          const p = s.senderId?._id === user?._id ? s.receiverId : s.senderId
          if (p?._id) map.set(p._id, p)
        })
        const wanted = searchParams.get('mentor')
        if (wanted && !map.has(wanted)) {
          try { const { data: u } = await api.get(`/users/${wanted}`); map.set(u._id, u) } catch { /* ignore */ }
        }
        setPartners([...map.values()])
        if (wanted) { setMentorId(wanted); setShowBook(true) }
      } catch { /* picker stays empty */ }
    }
    if (user?._id) loadPartners()
  }, [user?._id]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = sessions.filter(s => {
    if (view === 'upcoming') return ['upcoming', 'in-progress', 'pending'].includes(s.status)
    if (view === 'completed') return s.status === 'completed'
    if (view === 'cancelled') return s.status === 'cancelled'
    return true
  })

  const handleBook = async () => {
    if (!mentorId) return toast.error('Please choose who you are booking with')
    if (!skill.trim()) return toast.error('Please enter the skill')
    if (!selectedDate || !selectedSlot) return toast.error('Please select a date and time')

    const [h, m] = selectedSlot.split(':').map(Number)
    const scheduledAt = new Date(selectedDate)
    scheduledAt.setHours(h, m, 0, 0)

    if (!isFuture(scheduledAt)) return toast.error('Scheduled time must be in the future')

    try {
      setBooking(true)
      await api.post('/sessions', { mentorId, skill, scheduledAt, duration, type: sessionType, notes })
      toast.success('Session booked successfully!')
      setShowBook(false)
      if (searchParams.get('mentor')) setSearchParams({}, { replace: true })
      setMentorId(''); setSkill(''); setSelectedDate(''); setSelectedSlot('')
      setNotes(''); setDuration(60); setSessionType('video')
      loadSessions()
    } catch (err) {
      toast.error(errMsg(err, 'Failed to book session'))
    } finally {
      setBooking(false)
    }
  }

  const handleCancel = async (id) => {
    if (!confirm('Cancel this session?')) return
    try {
      await api.delete(`/sessions/${id}`)
      toast.success('Session cancelled')
      loadSessions()
    } catch (err) {
      toast.error(errMsg(err, 'Failed to cancel'))
    }
  }

  const handleComplete = async (id) => {
    try {
      await api.put(`/sessions/${id}`, { status: 'completed' })
      toast.success('Session marked as completed! +100 XP 🎉')
      loadSessions()
    } catch (err) {
      toast.error(errMsg(err, 'Failed to update'))
    }
  }

  const isMySession = (s) => {
    const myId = user?._id
    return s.mentor?._id === myId || s.learner?._id === myId
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Sessions 📅</h1>
          <p className="text-zinc-400 mt-0.5 text-sm">Manage your learning sessions</p>
        </div>
        <button onClick={() => setShowBook(true)} className="btn-primary">
          + Book Session
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {['upcoming', 'completed', 'cancelled', 'all'].map(v => (
          <button key={v} onClick={() => setView(v)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors
              ${view === v ? 'bg-brand-500 text-zinc-900' : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
      </div>

      {/* Sessions List */}
      <div className="space-y-3">
        {loading
          ? [...Array(3)].map((_, i) => <SkeletonSession key={i} />)
          : filtered.length === 0
            ? (
              <div className="card p-10 text-center">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-zinc-400">No {view === 'all' ? '' : view} sessions found</p>
                {view === 'upcoming' && (
                  <button onClick={() => setShowBook(true)} className="btn-primary mt-4 text-sm">
                    Book your first session
                  </button>
                )}
              </div>
            )
            : filtered.map(s => {
              const isMentor = s.mentor?._id === user?._id
              const other = isMentor ? s.learner : s.mentor
              const isUpcoming = ['upcoming', 'pending'].includes(s.status)

              return (
                <div key={s._id} className="card p-5 hover:border-zinc-700 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold text-sm overflow-hidden flex-shrink-0">
                        {other?.profilePic
                          ? <img src={other.profilePic} className="w-full h-full object-cover" alt="" />
                          : other?.name?.[0]?.toUpperCase() || '?'
                        }
                      </div>
                      <div>
                        <p className="font-medium text-zinc-100">{other?.name || 'Unknown'}</p>
                        <p className="text-xs text-zinc-500">{isMentor ? 'You are teaching' : 'Learning from'} • {s.skill}</p>
                      </div>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-500">
                    <span>📅 {format(new Date(s.scheduledAt), 'MMM d, yyyy')}</span>
                    <span>🕐 {format(new Date(s.scheduledAt), 'h:mm a')}</span>
                    <span>⏱ {s.duration} min</span>
                    <span>📹 {s.type}</span>
                  </div>

                  {s.notes && (
                    <p className="mt-2 text-xs text-zinc-500 italic">"{s.notes}"</p>
                  )}

                  {isUpcoming && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {s.type === 'video' && s.roomId && (
                        <a href={`https://meet.jit.si/skillswap-${s.roomId}`} target="_blank" rel="noopener noreferrer"
                          className="btn-primary text-xs py-1.5 px-3">📹 Join Video Room</a>
                      )}
                      {new Date(s.scheduledAt) <= new Date() && (
                        <button onClick={() => handleComplete(s._id)}
                          className="btn-secondary text-xs py-1.5 px-3 text-green-400 border-green-500/30">
                          ✓ Mark Complete
                        </button>
                      )}
                      <button onClick={() => handleCancel(s._id)}
                        className="btn-danger text-xs py-1.5 px-3">
                        ✕ Cancel
                      </button>
                    </div>
                  )}
                </div>
              )
            })
        }
      </div>

      {/* Book Session Modal */}
      {showBook && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Book a Session</h2>
              <button onClick={() => setShowBook(false)} className="text-zinc-500 hover:text-zinc-300 text-xl">×</button>
            </div>

            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Book with</label>
              <select className="input w-full" value={mentorId} onChange={e => setMentorId(e.target.value)}>
                <option value="">{partners.length ? 'Choose a swap partner' : 'No swap partners yet'}</option>
                {partners.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
              {partners.length === 0 && (
                <p className="text-xs text-zinc-600 mt-1">Accept a swap first, or open someone's profile and tap “Book a Session”.</p>
              )}
            </div>

            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Skill to Learn</label>
              <input className="input w-full" list="mentor-skills" placeholder="e.g. React Hooks, Data Analysis"
                value={skill} onChange={e => setSkill(e.target.value)} />
              <datalist id="mentor-skills">
                {(partners.find(p => p._id === mentorId)?.skillsOffered || []).map(k => <option key={k} value={k} />)}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Date</label>
                <input type="date" className="input w-full"
                  min={new Date().toISOString().split('T')[0]}
                  value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Time</label>
                <select className="input w-full" value={selectedSlot} onChange={e => setSelectedSlot(e.target.value)}>
                  <option value="">Pick time</option>
                  {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Duration (min)</label>
                <select className="input w-full" value={duration} onChange={e => setDuration(Number(e.target.value))}>
                  {[30, 45, 60, 90, 120].map(d => <option key={d} value={d}>{d} min</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-500 mb-1 block">Type</label>
                <select className="input w-full" value={sessionType} onChange={e => setSessionType(e.target.value)}>
                  <option value="video">Video</option>
                  <option value="chat">Chat</option>
                  <option value="in-person">In-person</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-500 mb-1 block">Notes (optional)</label>
              <textarea className="input w-full resize-none" rows={2} placeholder="Any specific topics or goals?"
                value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowBook(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleBook} disabled={booking} className="btn-primary flex-1 disabled:opacity-50">
                {booking ? 'Booking...' : 'Book Session'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
