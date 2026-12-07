import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { register, clearError } from '../store/authSlice'
import toast from 'react-hot-toast'

const LEVELS = ['Beginner', 'Intermediate', 'Expert']

export default function RegisterPage() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '', email: '', password: '', bio: '',
    skillsOffered: [], skillsWanted: [], experienceLevel: 'Beginner'
  })
  const [skillInput, setSkillInput] = useState({ offered: '', wanted: '' })
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useSelector(state => state.auth)

  useEffect(() => { dispatch(clearError()) }, [dispatch])

  const addSkill = (type) => {
    const val = skillInput[type].trim()
    if (!val) return
    const key = type === 'offered' ? 'skillsOffered' : 'skillsWanted'
    if (!form[key].includes(val)) {
      setForm(p => ({ ...p, [key]: [...p[key], val] }))
    }
    setSkillInput(p => ({ ...p, [type]: '' }))
  }

  const removeSkill = (type, skill) => {
    const key = type === 'offered' ? 'skillsOffered' : 'skillsWanted'
    setForm(p => ({ ...p, [key]: p[key].filter(s => s !== skill) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (step === 1) { if (form.name && form.email && form.password.length >= 6) setStep(2); return }
    if (form.skillsOffered.length === 0) { toast.error('Add at least one skill you offer'); return }
    const result = await dispatch(register({ ...form, email: form.email.trim() }))
    if (register.fulfilled.match(result)) { toast.success('Account created! Welcome!'); navigate('/dashboard') }
    else toast.error(result.payload || 'Registration failed')
  }

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center px-4 py-8">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[500px] h-[400px] bg-accent-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[300px] bg-brand-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-lg animate-slide-up">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-display font-black text-zinc-900">S</div>
            <span className="font-display font-bold text-xl text-gradient">SkillSwap</span>
          </Link>
          <h1 className="font-display text-3xl font-bold">Create your account</h1>
          <p className="text-zinc-400 mt-2 text-sm">Step {step} of 2</p>
          <div className="flex gap-2 justify-center mt-3">
            {[1,2].map(s => (
              <div key={s} className={`h-1 w-16 rounded-full transition-all duration-300 ${s <= step ? 'bg-brand-500' : 'bg-zinc-700'}`} />
            ))}
          </div>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit}>
            {step === 1 && (
              <div className="space-y-5 animate-fade-in">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Full Name</label>
                  <input className="input" placeholder="Alex Johnson" value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Email</label>
                  <input type="email" className="input" placeholder="you@example.com" value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Password</label>
                  <input type="password" className="input" placeholder="At least 6 characters" value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required minLength={6} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Experience Level</label>
                  <div className="grid grid-cols-3 gap-2">
                    {LEVELS.map(l => (
                      <button key={l} type="button"
                        onClick={() => setForm(p => ({ ...p, experienceLevel: l }))}
                        className={`py-2 px-3 rounded-xl text-sm font-medium border transition-all duration-200 ${
                          form.experienceLevel === l
                            ? 'bg-brand-500/15 border-brand-500/40 text-brand-400'
                            : 'bg-surface-800 border-zinc-700 text-zinc-400 hover:border-zinc-500'
                        }`}>{l}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Bio (optional)</label>
                  <textarea className="input resize-none" rows={3} placeholder="Tell others about yourself..."
                    value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} />
                </div>
                <button type="button" onClick={() => {
                  if (!form.name.trim() || !form.email.trim() || !form.password) { toast.error('Please fill all required fields'); return }
                  if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
                  setStep(2)
                }} className="btn-primary w-full py-3">Continue →</button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6 animate-fade-in">
                {/* Skills Offered */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-1">Skills You Offer <span className="text-brand-400">*</span></label>
                  <p className="text-xs text-zinc-500 mb-3">What can you teach others?</p>
                  <div className="flex gap-2">
                    <input className="input flex-1" placeholder="e.g. React, Python..." value={skillInput.offered}
                      onChange={e => setSkillInput(p => ({ ...p, offered: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill('offered'))} />
                    <button type="button" onClick={() => addSkill('offered')} className="btn-secondary px-4">Add</button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {form.skillsOffered.map(s => (
                      <span key={s} className="skill-tag-offer flex items-center gap-1.5">
                        {s}
                        <button type="button" onClick={() => removeSkill('offered', s)} className="hover:text-red-400 transition-colors">×</button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Skills Wanted */}
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-1">Skills You Want</label>
                  <p className="text-xs text-zinc-500 mb-3">What do you want to learn?</p>
                  <div className="flex gap-2">
                    <input className="input flex-1" placeholder="e.g. Figma, Spanish..." value={skillInput.wanted}
                      onChange={e => setSkillInput(p => ({ ...p, wanted: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill('wanted'))} />
                    <button type="button" onClick={() => addSkill('wanted')} className="btn-secondary px-4">Add</button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {form.skillsWanted.map(s => (
                      <span key={s} className="skill-tag-want flex items-center gap-1.5">
                        {s}
                        <button type="button" onClick={() => removeSkill('wanted', s)} className="hover:text-red-400 transition-colors">×</button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">← Back</button>
                  <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
                    {loading ? 'Creating...' : 'Create Account 🎉'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        <p className="text-center text-zinc-500 text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
