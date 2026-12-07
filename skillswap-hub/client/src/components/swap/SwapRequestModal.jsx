import { useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function SwapRequestModal({ targetUser, onClose, onSuccess }) {
  const { user } = useSelector(state => state.auth)
  const [form, setForm] = useState({ skillOffered: '', skillRequested: '', message: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.skillOffered || !form.skillRequested) {
      toast.error('Please select skills for the swap')
      return
    }
    setLoading(true)
    try {
      await api.post('/swaps/send', { receiverId: targetUser._id, ...form })
      toast.success('Swap request sent!')
      onSuccess?.()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold">Request Swap</h2>
          <button onClick={onClose} className="btn-ghost p-2 text-zinc-400">✕</button>
        </div>

        <div className="flex items-center gap-3 mb-6 p-4 bg-surface-800 rounded-xl">
          {targetUser.profilePic ? (
            <img src={targetUser.profilePic} alt={targetUser.name} className="w-10 h-10 avatar" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold">
              {targetUser.name?.[0]}
            </div>
          )}
          <div>
            <p className="font-medium text-zinc-100">{targetUser.name}</p>
            <p className="text-xs text-zinc-500">{targetUser.experienceLevel}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              Skill you'll offer <span className="text-brand-400">*</span>
            </label>
            {user?.skillsOffered?.length > 0 ? (
              <select className="input" value={form.skillOffered}
                onChange={e => setForm(p => ({ ...p, skillOffered: e.target.value }))} required>
                <option value="">Select a skill you offer</option>
                {user.skillsOffered.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            ) : (
              <input className="input" placeholder="Type the skill you'll teach"
                value={form.skillOffered} onChange={e => setForm(p => ({ ...p, skillOffered: e.target.value }))} required />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              Skill you want from them <span className="text-brand-400">*</span>
            </label>
            {targetUser?.skillsOffered?.length > 0 ? (
              <select className="input" value={form.skillRequested}
                onChange={e => setForm(p => ({ ...p, skillRequested: e.target.value }))} required>
                <option value="">Select a skill they offer</option>
                {targetUser.skillsOffered.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            ) : (
              <input className="input" placeholder="Type the skill you want to learn"
                value={form.skillRequested} onChange={e => setForm(p => ({ ...p, skillRequested: e.target.value }))} required />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">Message (optional)</label>
            <textarea className="input resize-none" rows={3}
              placeholder="Introduce yourself and explain what you're hoping to learn..."
              value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Sending...' : 'Send Request 🤝'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
