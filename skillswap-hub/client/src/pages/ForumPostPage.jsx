import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import api, { errMsg } from '../services/api'
import Avatar from '../components/common/Avatar'

const ago = (d) => (d && !isNaN(new Date(d)) ? formatDistanceToNow(new Date(d), { addSuffix: true }) : '')

export default function ForumPostPage() {
  const { postId } = useParams()
  const navigate = useNavigate()
  const { user } = useSelector(s => s.auth)
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [posting, setPosting] = useState(false)

  const isStaff = user?.isAdmin || ['admin', 'moderator'].includes(user?.role)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api.get(`/forum/${postId}`)
      .then(r => { if (!cancelled) setPost(r.data) })
      .catch(() => { if (!cancelled) setPost(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [postId])

  const handleLike = async () => {
    try {
      const { data } = await api.put(`/forum/${postId}/like`)
      setPost(p => ({ ...p, likes: data.likes, liked: data.liked }))
    } catch (err) { toast.error(errMsg(err, 'Failed to like')) }
  }

  const handleComment = async () => {
    const body = comment.trim()
    if (!body || posting) return
    setPosting(true)
    try {
      const { data } = await api.post(`/forum/${postId}/comments`, { body })
      setPost(p => ({ ...p, comments: [...(p.comments || []), data], commentCount: (p.commentCount || 0) + 1 }))
      setComment('')
      toast.success('Comment posted!')
    } catch (err) {
      toast.error(errMsg(err, 'Failed to post comment'))
    } finally { setPosting(false) }
  }

  const deleteComment = async (id) => {
    if (!confirm('Delete this comment?')) return
    try {
      await api.delete(`/forum/${postId}/comments/${id}`)
      setPost(p => ({ ...p, comments: p.comments.filter(c => c._id !== id), commentCount: Math.max(0, (p.commentCount || 1) - 1) }))
    } catch (err) { toast.error(errMsg(err, 'Failed to delete')) }
  }

  const deletePost = async () => {
    if (!confirm('Delete this post permanently?')) return
    try {
      await api.delete(`/forum/${postId}`)
      toast.success('Post deleted')
      navigate('/forum')
    } catch (err) { toast.error(errMsg(err, 'Failed to delete')) }
  }

  if (loading) return (
    <div className="flex justify-center py-24">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!post) return (
    <div className="p-6 max-w-3xl mx-auto text-center">
      <div className="card p-12">
        <div className="text-5xl mb-4">🕳️</div>
        <p className="text-zinc-400 mb-4">This post doesn't exist or was removed.</p>
        <button onClick={() => navigate('/forum')} className="btn-primary">Back to forum</button>
      </div>
    </div>
  )

  const comments = post.comments || []
  const canDeletePost = isStaff || post.author?._id === user?._id

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <button onClick={() => navigate('/forum')} className="btn-ghost mb-6 -ml-2 text-zinc-500">← Back to Forum</button>

      <article className="card p-6 mb-6 animate-fade-in">
        <div className="flex items-start gap-2 mb-4 flex-wrap">
          <span className="badge bg-surface-800 text-zinc-400">{post.category}</span>
          {post.tags?.map(t => <span key={t} className="badge bg-brand-500/10 text-brand-400">{t}</span>)}
        </div>
        <h1 className="font-display text-2xl font-bold mb-4 break-words">{post.title}</h1>

        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-zinc-800">
          <Avatar user={post.author} size="md" />
          <div className="min-w-0">
            <p className="font-medium text-sm">{post.author?.name || 'Deleted user'}</p>
            <p className="text-xs text-zinc-500">{ago(post.createdAt)} · {post.views} views</p>
          </div>
          {canDeletePost && <button onClick={deletePost} className="btn-danger text-xs py-1.5 px-3 ml-auto">Delete</button>}
        </div>

        <div className="text-zinc-300 leading-relaxed whitespace-pre-line break-words">{post.body}</div>

        <div className="flex items-center gap-4 mt-6 pt-4 border-t border-zinc-800">
          <button onClick={handleLike} className={`btn-ghost text-sm gap-2 ${post.liked ? 'text-brand-400' : ''}`}>
            👍 {post.likes} {post.likes === 1 ? 'Like' : 'Likes'}
          </button>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-500 text-sm">💬 {comments.length} comments</span>
        </div>
      </article>

      <div className="space-y-4 mb-6">
        <h2 className="font-display font-semibold">Comments ({comments.length})</h2>
        {comments.length === 0 && <p className="text-zinc-500 text-sm">No comments yet — start the conversation.</p>}
        {comments.map(c => (
          <div key={c._id} className="card p-4 animate-slide-up">
            <div className="flex items-center gap-2 mb-2">
              <Avatar user={c.author} size="xs" />
              <span className="text-sm font-medium">{c.author?.name || 'Deleted user'}</span>
              <span className="text-xs text-zinc-500 ml-auto">{ago(c.createdAt)}</span>
              {(isStaff || c.author?._id === user?._id) && (
                <button onClick={() => deleteComment(c._id)} className="text-zinc-600 hover:text-red-400 text-xs" aria-label="Delete comment">✕</button>
              )}
            </div>
            <p className="text-sm text-zinc-300 ml-9 whitespace-pre-line break-words">{c.body}</p>
          </div>
        ))}
      </div>

      {post.isLocked ? (
        <div className="card p-4 text-center text-zinc-500 text-sm">🔒 This post is locked.</div>
      ) : (
        <div className="card p-4">
          <h3 className="font-display font-semibold text-sm mb-3">Add a Comment</h3>
          <textarea value={comment} onChange={e => setComment(e.target.value)} maxLength={2000}
            placeholder="Share your thoughts..." rows={3} className="textarea mb-3" />
          <button onClick={handleComment} disabled={!comment.trim() || posting} className="btn-primary">
            {posting ? 'Posting…' : 'Post Comment'}
          </button>
        </div>
      )}
    </div>
  )
}
