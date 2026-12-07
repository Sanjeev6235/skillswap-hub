import { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { updateProfile } from '../store/authSlice'
import toast from 'react-hot-toast'

const LEVELS = ['Beginner', 'Intermediate', 'Expert']
const AVAILABILITIES = ['Online', 'Offline', 'Flexible']
const SUGGESTED_SKILLS = ['React', 'Node.js', 'Python', 'Figma', 'TypeScript', 'Vue.js', 'Flutter', 'Machine Learning', 'AWS', 'Docker', 'MongoDB', 'GraphQL', 'Swift', 'Kotlin', 'Photography', 'Video Editing', 'UX Research', 'Marketing', 'SEO', 'Public Speaking']

export default function EditProfilePage() {
  const { user, loading } = useSelector(state => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    profilePic: user?.profilePic || '',
    experienceLevel: user?.experienceLevel || 'Beginner',
    skillsOffered: user?.skillsOffered || [],
    skillsWanted: user?.skillsWanted || [],
    location: user?.location || '',
    availability: user?.availability || 'Flexible',
    github: user?.github || '',
    linkedin: user?.linkedin || '',
    website: user?.website || '',
    timezone: user?.timezone || '',
    languages: user?.languages || [],
  })
  const [skillInput, setSkillInput] = useState({ offered: '', wanted: '' })
  const [langInput, setLangInput] = useState('')
  const [activeSection, setActiveSection] = useState('basic')

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }))

  const addSkill = (type) => {
    const val = skillInput[type].trim()
    if (!val) return
    const key = type === 'offered' ? 'skillsOffered' : 'skillsWanted'
    if (!form[key].includes(val)) set(key, [...form[key], val])
    setSkillInput(p => ({ ...p, [type]: '' }))
  }

  const removeSkill = (type, skill) => {
    const key = type === 'offered' ? 'skillsOffered' : 'skillsWanted'
    set(key, form[key].filter(s => s !== skill))
  }

  const addSuggestedSkill = (skill, type) => {
    const key = type === 'offered' ? 'skillsOffered' : 'skillsWanted'
    if (!form[key].includes(skill)) set(key, [...form[key], skill])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await dispatch(updateProfile(form))
    if (updateProfile.fulfilled.match(result)) {
      toast.success('Profile updated! ✨')
      navigate('/profile')
    } else {
      toast.error(result.payload || 'Failed to update profile')
    }
  }

  const completeness = Math.round([
    form.name, form.bio, form.profilePic,
    form.skillsOffered.length > 0, form.skillsWanted.length > 0,
    form.location, form.github
  ].filter(Boolean).length / 7 * 100)

  const sections = [
    { id: 'basic', label: 'Basic Info', icon: '👤' },
    { id: 'skills', label: 'Skills', icon: '🎓' },
    { id: 'social', label: 'Social Links', icon: '🔗' },
    { id: 'preferences', label: 'Preferences', icon: '⚙️' },
  ]

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6 animate-fade-in">
        <div>
          <h1 className="font-display text-3xl font-bold">Edit Profile</h1>
          <p className="text-zinc-400 text-sm mt-1">Profile completeness: <span className="text-brand-400 font-semibold">{completeness}%</span></p>
        </div>
        <button onClick={() => navigate('/profile')} className="btn-ghost text-zinc-500">← Back</button>
      </div>

      {/* Completeness bar */}
      <div className="progress-bar mb-8">
        <div className="progress-fill bg-gradient-to-r from-brand-500 to-accent-500 transition-all duration-500" style={{ width: `${completeness}%` }} />
      </div>

      {/* Section nav */}
      <div className="flex gap-2 mb-8 overflow-x-auto no-scrollbar">
        {sections.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)}
            className={`filter-chip flex items-center gap-1.5 whitespace-nowrap ${activeSection === s.id ? 'active' : ''}`}>
            <span>{s.icon}</span>{s.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {/* BASIC INFO */}
        {activeSection === 'basic' && (
          <div className="space-y-5 animate-fade-in">
            <div className="card p-6">
              <h2 className="font-display font-semibold mb-5">Basic Information</h2>

              {/* Avatar */}
              <div className="flex items-center gap-5 mb-6">
                <div className="relative">
                  {form.profilePic ? (
                    <img src={form.profilePic} className="w-20 h-20 avatar" alt="" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-2xl font-bold text-zinc-900">
                      {form.name?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="text-xs text-zinc-400 mb-1 block">Profile Picture URL</label>
                  <input value={form.profilePic} onChange={e => set('profilePic', e.target.value)}
                    placeholder="https://..." className="input text-sm" />
                  <p className="text-xs text-zinc-600 mt-1">Paste an image URL or use Gravatar</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="text-xs text-zinc-400 mb-1.5 block">Full Name *</label>
                  <input value={form.name} onChange={e => set('name', e.target.value)}
                    className="input" placeholder="Your full name" required />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1.5 block">Experience Level</label>
                  <div className="grid grid-cols-3 gap-2">
                    {LEVELS.map(l => (
                      <button type="button" key={l} onClick={() => set('experienceLevel', l)}
                        className={`py-2 rounded-xl border text-sm font-medium transition-all ${
                          form.experienceLevel === l
                            ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                            : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                        }`}>{l}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1.5 block">Location</label>
                  <input value={form.location} onChange={e => set('location', e.target.value)}
                    className="input" placeholder="City, Country" />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1.5 block">Timezone</label>
                  <input value={form.timezone} onChange={e => set('timezone', e.target.value)}
                    className="input" placeholder="e.g. IST (UTC+5:30)" />
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-zinc-400">Bio</label>
                  <span className="text-xs text-zinc-600">{form.bio.length}/1000</span>
                </div>
                <textarea value={form.bio} onChange={e => set('bio', e.target.value)}
                  rows={4} maxLength={1000}
                  placeholder="Tell others about yourself, your background, and what you're passionate about..."
                  className="textarea" />
              </div>
            </div>
          </div>
        )}

        {/* SKILLS */}
        {activeSection === 'skills' && (
          <div className="space-y-5 animate-fade-in">
            {/* Offered Skills */}
            <div className="card p-6">
              <h2 className="font-display font-semibold mb-1">Skills I Can Teach 🎓</h2>
              <p className="text-zinc-500 text-xs mb-4">Skills you're willing to share with others</p>

              <div className="flex gap-2 mb-3">
                <input value={skillInput.offered}
                  onChange={e => setSkillInput(p => ({ ...p, offered: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill('offered'))}
                  placeholder="Type a skill and press Enter..." className="input flex-1 text-sm" />
                <button type="button" onClick={() => addSkill('offered')} className="btn-primary px-4">Add</button>
              </div>

              {form.skillsOffered.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {form.skillsOffered.map(s => (
                    <span key={s} className="skill-tag-offer gap-1.5">
                      {s}
                      <button type="button" onClick={() => removeSkill('offered', s)} className="text-brand-500 hover:text-red-400 transition-colors ml-1">×</button>
                    </span>
                  ))}
                </div>
              )}

              <div>
                <p className="text-xs text-zinc-600 mb-2">Quick add popular skills:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.filter(s => !form.skillsOffered.includes(s)).slice(0, 12).map(s => (
                    <button type="button" key={s} onClick={() => addSuggestedSkill(s, 'offered')}
                      className="text-xs px-2.5 py-1 rounded-full border border-dashed border-zinc-700 text-zinc-500 hover:border-brand-500/50 hover:text-brand-400 transition-all">
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Wanted Skills */}
            <div className="card p-6">
              <h2 className="font-display font-semibold mb-1">Skills I Want to Learn 📚</h2>
              <p className="text-zinc-500 text-xs mb-4">Skills you're looking to acquire through exchanges</p>

              <div className="flex gap-2 mb-3">
                <input value={skillInput.wanted}
                  onChange={e => setSkillInput(p => ({ ...p, wanted: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill('wanted'))}
                  placeholder="Type a skill and press Enter..." className="input flex-1 text-sm" />
                <button type="button" onClick={() => addSkill('wanted')} className="btn-accent px-4">Add</button>
              </div>

              {form.skillsWanted.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {form.skillsWanted.map(s => (
                    <span key={s} className="skill-tag-want gap-1.5">
                      {s}
                      <button type="button" onClick={() => removeSkill('wanted', s)} className="text-accent-500 hover:text-red-400 transition-colors ml-1">×</button>
                    </span>
                  ))}
                </div>
              )}

              <div>
                <p className="text-xs text-zinc-600 mb-2">Quick add:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.filter(s => !form.skillsWanted.includes(s)).slice(0, 12).map(s => (
                    <button type="button" key={s} onClick={() => addSuggestedSkill(s, 'wanted')}
                      className="text-xs px-2.5 py-1 rounded-full border border-dashed border-zinc-700 text-zinc-500 hover:border-accent-500/50 hover:text-accent-400 transition-all">
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SOCIAL LINKS */}
        {activeSection === 'social' && (
          <div className="card p-6 animate-fade-in space-y-5">
            <h2 className="font-display font-semibold">Social & Portfolio Links 🔗</h2>
            {[
              { key: 'github', icon: '🐙', label: 'GitHub', placeholder: 'github.com/username' },
              { key: 'linkedin', icon: '💼', label: 'LinkedIn', placeholder: 'linkedin.com/in/username' },
              { key: 'website', icon: '🌐', label: 'Personal Website', placeholder: 'yoursite.com' },
            ].map(link => (
              <div key={link.key}>
                <label className="text-xs text-zinc-400 mb-1.5 flex items-center gap-1.5">
                  <span>{link.icon}</span>{link.label}
                </label>
                <input value={form[link.key]} onChange={e => set(link.key, e.target.value)}
                  placeholder={link.placeholder} className="input" />
              </div>
            ))}
          </div>
        )}

        {/* PREFERENCES */}
        {activeSection === 'preferences' && (
          <div className="card p-6 animate-fade-in space-y-5">
            <h2 className="font-display font-semibold">Preferences ⚙️</h2>
            <div>
              <label className="text-xs text-zinc-400 mb-2 block">Availability</label>
              <div className="grid grid-cols-3 gap-2">
                {AVAILABILITIES.map(a => (
                  <button type="button" key={a} onClick={() => set('availability', a)}
                    className={`py-2 rounded-xl border text-sm transition-all ${
                      form.availability === a
                        ? 'border-brand-500 bg-brand-500/15 text-brand-400'
                        : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                    }`}>{a}</button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-400 mb-1.5 block">Languages Spoken</label>
              <div className="flex gap-2 mb-2">
                <input value={langInput} onChange={e => setLangInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      if (langInput.trim() && !form.languages.includes(langInput.trim())) {
                        set('languages', [...form.languages, langInput.trim()])
                        setLangInput('')
                      }
                    }
                  }}
                  placeholder="Add language..." className="input flex-1 text-sm" />
                <button type="button" onClick={() => {
                  if (langInput.trim() && !form.languages.includes(langInput.trim())) {
                    set('languages', [...form.languages, langInput.trim()])
                    setLangInput('')
                  }
                }} className="btn-secondary px-4">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.languages.map(l => (
                  <span key={l} className="skill-tag bg-surface-700 text-zinc-300">
                    {l}
                    <button type="button" onClick={() => set('languages', form.languages.filter(x => x !== l))} className="ml-1.5 text-zinc-500 hover:text-red-400">×</button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Sticky save button */}
        <div className="flex gap-3 mt-8">
          <button type="button" onClick={() => navigate('/profile')} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
            {loading ? (
              <span className="flex items-center gap-2 justify-center">
                <span className="w-4 h-4 border-2 border-zinc-900/30 border-t-zinc-900 rounded-full animate-spin" />
                Saving...
              </span>
            ) : '✓ Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
