import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { patchUser } from '../store/authSlice'
import { toUrl } from '../utils/url'
import api, { errMsg } from '../services/api'
import SwapRequestModal from '../components/swap/SwapRequestModal'
import toast from 'react-hot-toast'

export default function UserProfilePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: me } = useSelector(state => state.auth)
  const dispatch = useDispatch()
  const [canReview, setCanReview] = useState({ canReview: false, reason: null })
  const { onlineUsers } = useSelector(state => state.chat)
  const [user, setUser] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSwap, setShowSwap] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '', hoverRating: 0 })
  const [submittingReview, setSubmittingReview] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setUser(null)
    setActiveTab('overview')
    const fetchAll = async () => {
      try {
        const [userRes, reviewsRes] = await Promise.all([
          api.get(`/users/${id}`),
          api.get(`/reviews/user/${id}`),
        ])
        if (cancelled) return
        setUser(userRes.data)
        setReviews(reviewsRes.data)
        if (id !== me?._id) {
          api.post(`/users/${id}/view`).catch(() => {}) // throttled server-side
          api.get(`/reviews/can-review/${id}`).then(r => !cancelled && setCanReview(r.data)).catch(() => {})
        }
      } catch { if (!cancelled) toast.error('User not found') }
      finally { if (!cancelled) setLoading(false) }
    }
    fetchAll()
    return () => { cancelled = true }
  }, [id, me?._id])

  useEffect(() => { setBookmarked((me?.bookmarks || []).map(String).includes(id)) }, [me?.bookmarks, id])

  const toggleBookmark = async () => {
    try {
      const { data } = await api.post(`/users/bookmark/${id}`)
      dispatch(patchUser({ bookmarks: data.bookmarks }))
      toast.success(data.bookmarked ? 'Bookmarked! 🔖' : 'Removed from bookmarks')
    } catch (err) { toast.error(errMsg(err, 'Failed to update bookmark')) }
  }

  const submitReview = async () => {
    if (!reviewForm.rating) return toast.error('Please select a rating')
    setSubmittingReview(true)
    try {
      const res = await api.post('/reviews', { revieweeId: id, rating: reviewForm.rating, comment: reviewForm.comment })
      setReviews(prev => [res.data, ...prev])
      setReviewForm({ rating: 0, comment: '', hoverRating: 0 })
      toast.success('Review submitted! ⭐')
      api.get(`/reviews/can-review/${id}`).then(r => setCanReview(r.data)).catch(() => {})
      api.get(`/users/${id}`).then(r => setUser(r.data)).catch(() => {})
    } catch (e) {
      toast.error(errMsg(e, 'Failed to submit review'))
    } finally { setSubmittingReview(false) }
  }

  const isOnline = onlineUsers?.includes(id)
  const isOwnProfile = me?._id === id

  if (loading) return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="card overflow-hidden mb-6">
        <div className="skeleton h-24 rounded-none" />
        <div className="p-6"><div className="skeleton w-20 h-20 rounded-full mb-4 -mt-10" /><div className="skeleton h-6 w-40 mb-2" /><div className="skeleton h-4 w-24" /></div>
      </div>
    </div>
  )

  if (!user) return <div className="p-6 text-center text-zinc-500">User not found</div>

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <button onClick={() => navigate(-1)} className="btn-ghost mb-4 -ml-2 text-zinc-500">← Back</button>

      {/* Profile Card */}
      <div className="card overflow-hidden mb-6 animate-fade-in">
        <div className="h-28 bg-gradient-to-br from-brand-500/20 via-accent-500/15 to-brand-500/10 relative overflow-hidden">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="absolute rounded-full bg-white/5"
              style={{ width: `${50 + i * 25}px`, height: `${50 + i * 25}px`, top: `${i * 15}%`, left: `${i * 20}%` }} />
          ))}
        </div>
        <div className="px-6 pb-6 -mt-10">
          <div className="flex items-end justify-between mb-4">
            <div className="relative">
              {user.profilePic ? (
                <img src={user.profilePic} className="w-20 h-20 avatar ring-4 ring-surface-900" alt="" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-2xl font-bold text-zinc-900 ring-4 ring-surface-900">
                  {user.name?.[0]}
                </div>
              )}
              {isOnline ? <span className="dot-online" /> : <span className="dot-offline" />}
            </div>
            <div className="flex gap-2">
              {toUrl(user.github) && <a href={toUrl(user.github)} target="_blank" rel="noopener noreferrer" className="btn-icon text-xs">🐙</a>}
              {toUrl(user.linkedin) && <a href={toUrl(user.linkedin)} target="_blank" rel="noopener noreferrer" className="btn-icon text-xs">💼</a>}
              {!isOwnProfile && (
                <>
                  <button onClick={toggleBookmark} className={`btn-icon ${bookmarked ? 'text-brand-400 bg-brand-500/10 border-brand-500/30' : ''}`}>🔖</button>
                  <button onClick={() => navigate(`/chat/${id}`)} className="btn-secondary text-sm">💬 Message</button>
                  <button onClick={() => setShowSwap(true)} className="btn-primary text-sm">🤝 Swap</button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="font-display text-2xl font-bold">{user.name}</h1>
                {user.rating >= 4.8 && <span className="badge-gold badge text-xs">🏆 Top Rated</span>}
              </div>
              <p className="text-zinc-400 text-sm">{user.experienceLevel}</p>
              <div className="flex items-center gap-4 mt-1 text-xs text-zinc-500">
                {user.location && <span>📍 {user.location}</span>}
                <span className={`${isOnline ? 'text-brand-400' : 'text-zinc-500'}`}>
                  {isOnline ? '🟢 Online' : '⚫ Offline'}
                </span>
              </div>
              {user.rating > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(s => <span key={s} className={`text-base ${s <= Math.round(user.rating) ? 'text-gold-400' : 'text-zinc-700'}`}>★</span>)}
                  </div>
                  <span className="text-sm text-zinc-400">{Number(user.rating).toFixed(1)} ({user.ratingCount} reviews)</span>
                </div>
              )}
            </div>
          </div>

          {user.bio && <p className="text-zinc-300 mt-4 leading-relaxed text-sm">{user.bio}</p>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {['overview', 'skills', 'reviews'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`nav-tab capitalize ${activeTab === tab ? 'active' : ''}`}>{tab}</button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-5 animate-fade-in">
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Skills Offered', value: user.skillsOffered?.length || 0, icon: '🎓', color: 'text-brand-400' },
              { label: 'Skills Wanted', value: user.skillsWanted?.length || 0, icon: '📚', color: 'text-accent-400' },
              { label: 'Reviews', value: reviews.length, icon: '⭐', color: 'text-gold-400' },
            ].map(s => (
              <div key={s.label} className="stat-card text-center">
                <span className="text-xl mx-auto">{s.icon}</span>
                <div className={`stat-value text-xl ${s.color}`}>{s.value}</div>
                <div className="stat-label text-xs">{s.label}</div>
              </div>
            ))}
          </div>
          {user.portfolio?.length > 0 && (
            <div className="card p-5">
              <h3 className="font-display font-semibold mb-3">Portfolio 📂</h3>
              <div className="space-y-2">
                {user.portfolio.slice(0, 6).map(it => (
                  <div key={it._id} className="flex items-center gap-3 text-sm">
                    <span>{{ project: '📁', certificate: '🏅', resume: '📄', link: '🔗' }[it.type] || '📎'}</span>
                    {toUrl(it.url)
                      ? <a href={toUrl(it.url)} target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:text-brand-300 truncate">{it.title}</a>
                      : <span className="truncate">{it.title}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
          {!isOwnProfile && (
            <button onClick={() => navigate(`/sessions?mentor=${id}`)} className="btn-primary w-full gap-2">
              📅 Book a Session with {user.name.split(' ')[0]}
            </button>
          )}
        </div>
      )}

      {/* SKILLS */}
      {activeTab === 'skills' && (
        <div className="space-y-5 animate-fade-in">
          <div className="card p-5">
            <h3 className="font-display font-semibold mb-3">Offers to Teach 🎓</h3>
            <div className="flex flex-wrap gap-2">
              {user.skillsOffered?.map(s => <span key={s} className="skill-tag-offer px-4 py-2">{s}</span>)}
              {!user.skillsOffered?.length && <p className="text-zinc-500 text-sm">No skills listed</p>}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-display font-semibold mb-3">Wants to Learn 📚</h3>
            <div className="flex flex-wrap gap-2">
              {user.skillsWanted?.map(s => <span key={s} className="skill-tag-want px-4 py-2">{s}</span>)}
              {!user.skillsWanted?.length && <p className="text-zinc-500 text-sm">No skills listed</p>}
            </div>
          </div>
        </div>
      )}

      {/* REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="space-y-5 animate-fade-in">
          {/* Write review */}
          {!isOwnProfile && !canReview.canReview && (
            <div className="card p-4 text-sm text-zinc-500">
              {canReview.reason === 'already_reviewed' ? '✅ You have already reviewed this person for your swap.' : '🤝 Complete or accept a swap with this person to leave a review.'}
            </div>
          )}
          {!isOwnProfile && canReview.canReview && (
            <div className="card p-5">
              <h3 className="font-display font-semibold mb-3">Leave a Review</h3>
              <div className="flex gap-1 mb-3">
                {[1,2,3,4,5].map(s => (
                  <button key={s} type="button"
                    onMouseEnter={() => setReviewForm(p => ({ ...p, hoverRating: s }))}
                    onMouseLeave={() => setReviewForm(p => ({ ...p, hoverRating: 0 }))}
                    onClick={() => setReviewForm(p => ({ ...p, rating: s }))}
                    className="text-2xl transition-transform hover:scale-125">
                    <span className={(reviewForm.hoverRating || reviewForm.rating) >= s ? 'text-gold-400' : 'text-zinc-700'}>★</span>
                  </button>
                ))}
                {reviewForm.rating > 0 && <span className="text-sm text-zinc-400 ml-2 self-center">{['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][reviewForm.rating]}</span>}
              </div>
              <textarea value={reviewForm.comment}
                onChange={e => setReviewForm(p => ({ ...p, comment: e.target.value }))}
                placeholder="Share your experience with this mentor..."
                rows={3} className="textarea mb-3" />
              <button onClick={submitReview} disabled={submittingReview || !reviewForm.rating} className="btn-primary text-sm">
                {submittingReview ? 'Submitting...' : 'Submit Review ⭐'}
              </button>
            </div>
          )}

          {/* Reviews list */}
          {reviews.length > 0 ? (
            reviews.map((review, i) => (
              <div key={review._id} className="card p-5 animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold text-sm flex-shrink-0">
                    {review.reviewer?.name?.[0]}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{review.reviewer?.name}</p>
                    <div className="flex gap-0.5">
                      {[1,2,3,4,5].map(s => <span key={s} className={`text-xs ${s <= review.rating ? 'text-gold-400' : 'text-zinc-700'}`}>★</span>)}
                    </div>
                  </div>
                </div>
                {review.comment && <p className="text-zinc-300 text-sm leading-relaxed">{review.comment}</p>}
              </div>
            ))
          ) : (
            <div className="card p-12 text-center">
              <div className="text-4xl mb-3">⭐</div>
              <p className="text-zinc-400">No reviews yet. Be the first to review {user.name}!</p>
            </div>
          )}
        </div>
      )}

      {showSwap && (
        <SwapRequestModal targetUser={user} onClose={() => setShowSwap(false)}
          onSuccess={() => { setShowSwap(false); toast.success('Swap request sent! 🎉') }} />
      )}
    </div>
  )
}
