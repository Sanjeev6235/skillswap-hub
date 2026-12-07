import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import api, { errMsg } from '../services/api'
import Avatar from '../components/common/Avatar'
import toast from 'react-hot-toast'

const CATEGORIES = ['All', 'General', 'Tech', 'Design', 'Career', 'Projects', 'Help', 'Resources']

export default function ForumPage() {
  const navigate = useNavigate()
  const [posts, setPosts] = useState([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('latest')
  const [showNew, setShowNew] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', body: '', category: 'General', tags: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams()
    if (category !== 'All') params.set('category', category)
    if (search.trim()) params.set('search', search.trim())
    params.set('sort', sort)
    setLoadingPosts(true)
    const t = setTimeout(() => {
      api.get(`/forum?${params}`)
        .then(r => setPosts(r.data))
        .catch((err) => toast.error(errMsg(err, 'Failed to load posts')))
        .finally(() => setLoadingPosts(false))
    }, 300)
    return () => clearTimeout(t)
  }, [category, search, sort])

  const handleLike = async (id) => {
    try {
      const { data } = await api.put(`/forum/${id}/like`)
      setPosts(prev => prev.map(p => p._id === id ? { ...p, likes: data.likes, liked: data.liked } : p))
    } catch (err) { toast.error(errMsg(err, 'Failed to like')) }
  }

  const handleSubmit = async () => {
    if (!newPost.title.trim() || !newPost.body.trim()) return toast.error('Title and content are required')
    setSubmitting(true)
    try {
      const { data } = await api.post('/forum', newPost)
      if (category === 'All' || category === data.category) setPosts(prev => [data, ...prev])
      setNewPost({ title: '', body: '', category: 'General', tags: '' })
      setShowNew(false)
      toast.success('Post published! 🎉')
    } catch (err) {
      toast.error(errMsg(err, 'Failed to publish'))
    } finally { setSubmitting(false) }
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 animate-fade-in">
        <div>
          <h1 className="font-display text-3xl font-bold">Community Forum 🗣️</h1>
          <p className="text-zinc-400 mt-1">Discuss, share, and learn together</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">+ New Post</button>
      </div>

      {/* Search & filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search posts or tags..." className="input pl-9" />
        </div>
        <select value={sort} onChange={e => setSort(e.target.value)} className="select w-auto">
          <option value="latest">Latest</option>
          <option value="popular">Most Popular</option>
        </select>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6">
        {CATEGORIES.map(cat => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`filter-chip whitespace-nowrap ${category === cat ? 'active' : ''}`}>
            {cat}
          </button>
        ))}
      </div>

      {/* Posts */}
      {loadingPosts && posts.length === 0 && (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>
      )}
      <div className="space-y-4">
        {posts.map((post, i) => (
          <div key={post._id} className="forum-post animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
            {post.isPinned && (
              <span className="text-xs text-gold-400 font-medium mb-2 flex items-center gap-1">📌 Pinned</span>
            )}
            <div className="flex gap-4">
              {/* Vote column */}
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <button onClick={() => handleLike(post._id)} className={`vote-btn ${post.liked ? 'text-brand-400' : ''}`} aria-label="Upvote">
                  <span className="text-xl">▲</span>
                  <span className="text-sm font-semibold">{post.likes}</span>
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-display font-semibold text-zinc-100 hover:text-brand-400 transition-colors cursor-pointer"
                    onClick={() => navigate(`/forum/${post._id}`)}>
                    {post.title}
                  </h3>
                  <span className="badge bg-surface-800 text-zinc-400 flex-shrink-0">{post.category}</span>
                </div>
                <p className="text-zinc-400 text-sm truncate-2 mb-3">{post.body}</p>

                {/* Tags */}
                {post.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {post.tags.map(tag => (
                      <span key={tag} className="skill-tag bg-surface-800 text-zinc-400">{tag}</span>
                    ))}
                  </div>
                )}

                {/* Meta */}
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <div className="flex items-center gap-1.5">
                    <Avatar user={post.author} size="sm" />
                    <span>{post.author?.name}</span>
                  </div>
                  <span>💬 {post.commentCount || 0}</span>
                  <span>👁️ {post.views}</span>
                  <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {!loadingPosts && posts.length === 0 && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="font-display font-semibold text-zinc-300 mb-2">No posts found</h3>
            <p className="text-zinc-500">Be the first to start a discussion!</p>
          </div>
        )}
      </div>

      {/* New Post Modal */}
      {showNew && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowNew(false)}>
          <div className="modal-content max-w-2xl w-full">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-xl font-bold">Create New Post</h2>
              <button onClick={() => setShowNew(false)} className="btn-icon">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Title *</label>
                <input value={newPost.title} onChange={e => setNewPost(p => ({ ...p, title: e.target.value }))}
                  placeholder="Write a clear, descriptive title" className="input" />
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Content *</label>
                <textarea value={newPost.body} onChange={e => setNewPost(p => ({ ...p, body: e.target.value }))}
                  placeholder="Share your thoughts, questions, or ideas..." rows={5} className="textarea" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Category</label>
                  <select value={newPost.category} onChange={e => setNewPost(p => ({ ...p, category: e.target.value }))} className="select">
                    {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Tags (comma-separated)</label>
                  <input value={newPost.tags} onChange={e => setNewPost(p => ({ ...p, tags: e.target.value }))}
                    placeholder="React, Learning, Tips" className="input" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowNew(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Publishing...' : 'Publish Post'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
