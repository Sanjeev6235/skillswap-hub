import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api, { errMsg } from '../services/api'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

const TABS = ['All', 'Pending', 'Accepted', 'Completed', 'Rejected']

export default function SwapsPage() {
  const { user } = useSelector(state => state.auth)
  const [swaps, setSwaps] = useState([])
  const [tab, setTab] = useState('All')
  const [loading, setLoading] = useState(true)
  const [ratingSwap, setRatingSwap] = useState(null)
  const navigate = useNavigate()

  const fetchSwaps = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/swaps')
      setSwaps(data)
    } catch { toast.error('Failed to load swaps') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchSwaps() }, [])

  const matches = (s, t) => t === 'All' || s.status === t.toLowerCase() || (t === 'Rejected' && s.status === 'cancelled')
  const filtered = swaps.filter(s => matches(s, tab))

  const handleAccept = async (id) => {
    try {
      await api.put(`/swaps/${id}/accept`)
      setSwaps(prev => prev.map(s => s._id === id ? { ...s, status: 'accepted' } : s))
      toast.success('Swap accepted! 🎉')
    } catch (err) { toast.error(errMsg(err, 'Failed')) }
  }

  const handleReject = async (id) => {
    try {
      await api.put(`/swaps/${id}/reject`)
      setSwaps(prev => prev.map(s => s._id === id ? { ...s, status: 'rejected' } : s))
      toast.success('Swap rejected')
    } catch (err) { toast.error(errMsg(err, 'Failed')) }
  }

  const handleCancel = async (id) => {
    if (!confirm('Withdraw this swap request?')) return
    try {
      await api.put(`/swaps/${id}/cancel`)
      setSwaps(prev => prev.map(s => s._id === id ? { ...s, status: 'cancelled' } : s))
      toast.success('Request withdrawn')
    } catch (err) { toast.error(errMsg(err, 'Failed')) }
  }

  const handleComplete = async (id) => {
    try {
      await api.put(`/swaps/${id}/complete`)
      setSwaps(prev => prev.map(s => s._id === id ? { ...s, status: 'completed' } : s))
      toast.success('Swap completed! +150 XP 🎉')
    } catch (err) { toast.error(errMsg(err, 'Failed')) }
  }

  const isIncoming = (swap) => swap.receiverId?._id === user?._id || swap.receiverId === user?._id

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold">Swap Requests</h1>
        <p className="text-zinc-400 mt-1">Manage your skill exchange requests</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-surface-900 p-1 rounded-xl border border-zinc-800 w-fit max-w-full overflow-x-auto no-scrollbar">
        {TABS.map(t => (
          <button key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              tab === t ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20' : 'text-zinc-400 hover:text-zinc-200'
            }`}>{t}
            <span className="ml-1.5 text-xs opacity-60">
              ({swaps.filter(s => matches(s, t)).length})
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 card">
          <div className="text-5xl mb-4">🤝</div>
          <p className="text-zinc-400">No {tab.toLowerCase()} swap requests</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((swap, i) => {
            const incoming = isIncoming(swap)
            const partner = incoming ? swap.senderId : swap.receiverId
            const statusColors = {
              pending: 'badge-pending',
              accepted: 'badge-accepted',
              rejected: 'badge-rejected',
              completed: 'bg-zinc-500/15 text-zinc-400',
              cancelled: 'badge-rejected'
            }

            return (
              <div key={swap._id} className="card p-5 animate-slide-up" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-start gap-4">
                  <div className="relative flex-shrink-0 cursor-pointer" onClick={() => navigate(`/users/${partner?._id}`)}>
                    {partner?.profilePic ? (
                      <img src={partner.profilePic} className="w-11 h-11 avatar" alt="" />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold">
                        {partner?.name?.[0]}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-zinc-100">{partner?.name}</span>
                      <span className={statusColors[swap.status]}>{swap.status}</span>
                      <span className="text-xs text-zinc-500 ml-auto">
                        {formatDistanceToNow(new Date(swap.createdAt), { addSuffix: true })}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2 flex-wrap text-sm">
                      <span className="skill-tag-offer">{swap.skillOffered}</span>
                      <span className="text-zinc-600">↔</span>
                      <span className="skill-tag-want">{swap.skillRequested}</span>
                    </div>

                    {swap.message && (
                      <p className="text-zinc-500 text-xs mt-2 italic">"{swap.message}"</p>
                    )}

                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {incoming && swap.status === 'pending' && (
                        <>
                          <button onClick={() => handleAccept(swap._id)} className="btn-primary text-xs py-1.5 px-4">✓ Accept</button>
                          <button onClick={() => handleReject(swap._id)} className="btn-danger text-xs py-1.5 px-4">✕ Decline</button>
                        </>
                      )}
                      {!incoming && swap.status === 'pending' && (
                        <button onClick={() => handleCancel(swap._id)} className="btn-danger text-xs py-1.5 px-4">↩ Withdraw</button>
                      )}
                      {['accepted', 'completed'].includes(swap.status) && (
                        <button onClick={() => navigate(`/chat/${partner?._id}`)} className="btn-primary text-xs py-1.5 px-4">
                          💬 Open Chat
                        </button>
                      )}
                      {swap.status === 'accepted' && (
                        <button onClick={() => handleComplete(swap._id)} className="btn-secondary text-xs py-1.5 px-4 text-green-400 border-green-500/30">
                          ✓ Complete
                        </button>
                      )}
                      {['accepted', 'completed'].includes(swap.status) && !(swap.ratedBy || []).includes(user?._id) && (
                        <button onClick={() => setRatingSwap(swap)} className="btn-secondary text-xs py-1.5 px-4">
                          ⭐ Rate
                        </button>
                      )}
                      <span className="text-xs text-zinc-600">{incoming ? '← Received' : '→ Sent'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Rating modal */}
      {ratingSwap && (
        <RatingModal swap={ratingSwap} onClose={() => setRatingSwap(null)} onSuccess={fetchSwaps} />
      )}
    </div>
  )
}

function RatingModal({ swap, onClose, onSuccess }) {
  const [rating, setRating] = useState(5)
  const [review, setReview] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.put(`/swaps/${swap._id}/rate`, { rating, review })
      toast.success('Rating submitted!')
      onSuccess()
      onClose()
    } catch (err) { toast.error(errMsg(err, 'Failed to submit rating')) }
    finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold">Rate this Swap</h2>
          <button onClick={onClose} className="btn-ghost p-2">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">Your Rating</label>
            <div className="flex gap-2 justify-center">
              {[1,2,3,4,5].map(n => (
                <button key={n} type="button" onClick={() => setRating(n)}
                  className={`text-3xl transition-transform hover:scale-110 ${n <= rating ? 'text-yellow-400' : 'text-zinc-700'}`}>
                  ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Review (optional)</label>
            <textarea className="input resize-none" rows={3} placeholder="How was the experience?"
              value={review} onChange={e => setReview(e.target.value)} />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Submitting...' : 'Submit Rating ⭐'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
