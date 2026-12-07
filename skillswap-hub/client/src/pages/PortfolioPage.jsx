import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { updateProfile } from '../store/authSlice'
import { toUrl } from '../utils/url'
import toast from 'react-hot-toast'
import api, { errMsg } from '../services/api'

const typeIcons = { project: '📁', certificate: '🏅', resume: '📄', link: '🔗' }

export default function PortfolioPage() {
  const { user } = useSelector(s => s.auth)
  const dispatch = useDispatch()
  const [scores, setScores] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [items, setItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newItem, setNewItem] = useState({ title: '', desc: '', type: 'project', url: '', tags: '' })
  const [social, setSocial] = useState({ github: user?.github || '', linkedin: user?.linkedin || '', website: user?.website || '' })
  const [editSocial, setEditSocial] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState('all')

  const loadScores = async () => {
    setAnalyzing(true)
    try {
      const { data } = await api.get('/ai/analyze')
      setScores(data)
    } catch (err) { toast.error(errMsg(err, 'Analysis failed')) }
    finally { setAnalyzing(false) }
  }

  useEffect(() => {
    api.get('/users/portfolio')
      .then(r => setItems(r.data))
      .catch(() => toast.error('Failed to load portfolio'))
      .finally(() => setLoadingItems(false))
    loadScores()
  }, [])

  useEffect(() => {
    setSocial({ github: user?.github || '', linkedin: user?.linkedin || '', website: user?.website || '' })
  }, [user?.github, user?.linkedin, user?.website])

  const filtered = activeTab === 'all' ? items : items.filter(i => i.type === activeTab)

  const saveSocial = async () => {
    const result = await dispatch(updateProfile(social))
    if (updateProfile.fulfilled.match(result)) { toast.success('Links saved'); setEditSocial(false); loadScores() }
    else toast.error(result.payload || 'Failed to save links')
  }

  const handleAdd = async () => {
    if (!newItem.title.trim()) return toast.error('Title required')
    setSubmitting(true)
    try {
      const { data } = await api.post('/users/portfolio', newItem)
      setItems(prev => [data, ...prev])
      setNewItem({ title: '', desc: '', type: 'project', url: '', tags: '' })
      setShowAdd(false)
      toast.success('Portfolio item added! ✨')
      loadScores()
    } catch (err) { toast.error(errMsg(err, 'Failed to add item')) }
    finally { setSubmitting(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Remove this item from your portfolio?')) return
    try {
      await api.delete(`/users/portfolio/${id}`)
      setItems(prev => prev.filter(i => i._id !== id))
      toast.success('Removed from portfolio')
      loadScores()
    } catch (err) { toast.error(errMsg(err, 'Failed to remove')) }
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 animate-fade-in">
        <div>
          <h1 className="font-display text-3xl font-bold">Portfolio 📂</h1>
          <p className="text-zinc-400 mt-1">Showcase your work, certificates, and achievements</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">+ Add Item</button>
      </div>

      {/* Social links */}
      <div className="card p-5 mb-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold">Social Links & Profiles</h3>
          <button onClick={() => (editSocial ? saveSocial() : setEditSocial(true))} className="btn-ghost text-xs">
            {editSocial ? 'Save' : 'Edit'}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { icon: '🐙', label: 'GitHub', key: 'github', placeholder: 'github.com/username' },
            { icon: '💼', label: 'LinkedIn', key: 'linkedin', placeholder: 'linkedin.com/in/username' },
            { icon: '🌐', label: 'Website', key: 'website', placeholder: 'yoursite.com' },
          ].map(link => (
            <div key={link.key} className="flex items-center gap-2 p-3 bg-surface-800 rounded-xl border border-zinc-700">
              <span className="text-lg flex-shrink-0">{link.icon}</span>
              {editSocial ? (
                <input value={social[link.key]} onChange={e => setSocial(p => ({ ...p, [link.key]: e.target.value }))}
                  placeholder={link.placeholder} className="bg-transparent text-xs text-zinc-300 outline-none flex-1 min-w-0" />
              ) : (
                <span className="text-xs text-zinc-400 truncate flex-1">
                  {social[link.key] || <span className="text-zinc-600">Not set</span>}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* AI Analyzer */}
      <div className="card-gradient p-5 mb-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl">🤖</span>
          <div>
            <h3 className="font-display font-semibold">AI Profile Analyzer</h3>
            <p className="text-xs text-zinc-400">Get AI-powered suggestions to improve your profile</p>
          </div>
          <button onClick={loadScores} disabled={analyzing} className="btn-accent ml-auto text-xs py-2 px-4">
            {analyzing ? 'Analyzing…' : 'Re-analyze'}
          </button>
        </div>
        <div className="space-y-2">
          {[
            { label: 'Profile Completeness', value: scores?.scores.completeness ?? 0, color: 'bg-brand-500' },
            { label: 'Portfolio Score', value: scores?.scores.portfolio ?? 0, color: 'bg-accent-500' },
            { label: 'Visibility Score', value: scores?.scores.visibility ?? 0, color: 'bg-blue-500' },
          ].map(sc => (
            <div key={sc.label} className="flex items-center gap-3">
              <span className="text-xs text-zinc-400 w-36 flex-shrink-0">{sc.label}</span>
              <div className="flex-1 progress-bar">
                <div className={`progress-fill ${sc.color}`} style={{ width: `${sc.value}%` }} />
              </div>
              <span className="text-xs font-semibold text-zinc-300 w-8 text-right">{sc.value}%</span>
            </div>
          ))}
          {scores?.suggestions?.[0] && <p className="text-xs text-zinc-400 pt-2">{scores.suggestions[0].icon} {scores.suggestions[0].text}</p>}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {[['all', 'All Items'], ['project', '📁 Projects'], ['certificate', '🏅 Certificates'], ['resume', '📄 Resume']].map(([val, label]) => (
          <button key={val} onClick={() => setActiveTab(val)}
            className={`filter-chip ${activeTab === val ? 'active' : ''}`}>{label}</button>
        ))}
      </div>

      {/* Portfolio grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filtered.map((item, i) => (
          <div key={item._id} className="card p-5 group animate-slide-up" style={{ animationDelay: `${i * 70}ms` }}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{typeIcons[item.type] || '📎'}</span>
                <div>
                  <h4 className="font-display font-semibold text-sm">{item.title}</h4>
                  <span className="badge bg-surface-800 text-zinc-500 text-xs capitalize">{item.type}</span>
                </div>
              </div>
              <button onClick={() => handleDelete(item._id)}
                className="btn-icon sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-xs text-red-400">🗑️</button>
            </div>
            <p className="text-zinc-400 text-xs mb-3 truncate-2">{item.desc}</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {item.tags?.map(tag => <span key={tag} className="skill-tag-offer text-xs">{tag}</span>)}
            </div>
            {item.url && (
              <a href={toUrl(item.url)} target="_blank" rel="noopener noreferrer"
                className="text-xs text-brand-400 hover:text-brand-300 transition-colors flex items-center gap-1">
                🔗 View →
              </a>
            )}
          </div>
        ))}

        {/* Add placeholder */}
        <button onClick={() => setShowAdd(true)}
          className="border-2 border-dashed border-zinc-700 hover:border-brand-500/50 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 text-zinc-500 hover:text-brand-400 transition-all duration-300 group">
          <span className="text-4xl group-hover:scale-110 transition-transform">+</span>
          <span className="text-sm font-medium">Add New Item</span>
        </button>
      </div>

      {/* Add Item Modal */}
      {showAdd && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-xl font-bold">Add Portfolio Item</h2>
              <button onClick={() => setShowAdd(false)} className="btn-icon">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(typeIcons).map(([type, icon]) => (
                    <button key={type} onClick={() => setNewItem(p => ({ ...p, type }))}
                      className={`p-2 rounded-xl border text-center transition-all ${newItem.type === type ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-zinc-700 text-zinc-500'}`}>
                      <div className="text-2xl mb-1">{icon}</div>
                      <div className="text-xs capitalize">{type}</div>
                    </button>
                  ))}
                </div>
              </div>
              <input value={newItem.title} onChange={e => setNewItem(p => ({ ...p, title: e.target.value }))}
                placeholder="Title *" className="input" />
              <textarea value={newItem.desc} onChange={e => setNewItem(p => ({ ...p, desc: e.target.value }))}
                placeholder="Description" rows={2} className="textarea" />
              <input value={newItem.url} onChange={e => setNewItem(p => ({ ...p, url: e.target.value }))}
                placeholder="Link to the project / certificate (optional)" className="input" />
              <input value={newItem.tags} onChange={e => setNewItem(p => ({ ...p, tags: e.target.value }))}
                placeholder="Tags (comma-separated): React, Node.js" className="input" />
              <div className="flex gap-3">
                <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={handleAdd} disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Adding...' : 'Add to Portfolio'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
