import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'

const features = [
  { icon: '🤖', title: 'AI-Powered Matching', desc: 'Smart algorithm connects you with skill partners who perfectly complement your goals.' },
  { icon: '🤝', title: 'Skill Exchanges', desc: 'Trade knowledge without money. Offer what you know, learn what you want.' },
  { icon: '📹', title: 'Live Video Sessions', desc: 'Built-in video calling with screen sharing for real mentorship experiences.' },
  { icon: '📅', title: 'Session Booking', desc: 'Schedule sessions with a beautiful calendar. Never miss a learning opportunity.' },
  { icon: '🏆', title: 'Gamification', desc: 'Earn XP, unlock badges, climb the leaderboard. Learning feels like a game.' },
  { icon: '📊', title: 'Analytics Dashboard', desc: 'Track your growth, sessions, and impact with rich visual analytics.' },
  { icon: '🗣️', title: 'Community Forum', desc: 'Discuss ideas, share resources, and get help from the community.' },
  { icon: '🔔', title: 'Real-time Alerts', desc: 'Instant notifications for swap requests, messages, and sessions via Socket.io.' },
]

const skills = ['React', 'Python', 'Figma', 'Photography', 'Spanish', 'Guitar', 'Machine Learning', 'Marketing', 'Video Editing', 'Cooking', 'TypeScript', 'Finance', 'Yoga', 'Flutter']

const stats = [
  { value: '12,000+', label: 'Active Members' },
  { value: '50,000+', label: 'Skills Exchanged' },
  { value: '98%', label: 'Satisfaction Rate' },
  { value: '140+', label: 'Skill Categories' },
]

const testimonials = [
  { name: 'Priya Sharma', role: 'UX Designer', text: 'I learned React in 2 months by teaching Figma. The quality of mentors here is incredible.', rating: 5, avatar: 'P' },
  { name: 'Arjun Mehta', role: 'Data Scientist', text: 'SkillSwap helped me transition into ML/AI. My swap partner became a close friend and collaborator.', rating: 5, avatar: 'A' },
  { name: 'Sneha Patel', role: 'Indie Developer', text: 'The AI matching is surprisingly accurate. Got paired with the perfect mentor on my first try!', rating: 5, avatar: 'S' },
]

const FloatingSkill = ({ skill, style }) => (
  <div className="absolute px-3 py-1.5 rounded-full glass text-xs font-medium text-zinc-300 animate-float pointer-events-none select-none" style={style}>
    {skill}
  </div>
)

export default function LandingPage() {
  const [currentSkill, setCurrentSkill] = useState(0)
  const rotatingSkills = ['React', 'Python', 'Figma', 'Public Speaking', 'Machine Learning', 'Photography']

  useEffect(() => {
    const interval = setInterval(() => setCurrentSkill(i => (i + 1) % rotatingSkills.length), 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* ── NAV ───────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 glass-dark border-b border-zinc-800/60">
        <div className="flex items-center justify-between px-6 md:px-16 py-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-display font-black text-zinc-900 shadow-glow-brand">S</div>
            <span className="font-display font-bold text-xl text-gradient">SkillSwap</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
            <a href="#features" className="hover:text-zinc-100 transition-colors">Features</a>
            <a href="#how" className="hover:text-zinc-100 transition-colors">How it Works</a>
            <a href="#testimonials" className="hover:text-zinc-100 transition-colors">Reviews</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost text-sm hidden sm:flex">Sign in</Link>
            <Link to="/register" className="btn-primary text-sm">Get Started Free →</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ──────────────────────────────────────────── */}
      <section className="relative px-6 md:px-16 pt-24 pb-28 text-center overflow-hidden max-w-7xl mx-auto">
        {/* Background blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Floating skill pills */}
        <FloatingSkill skill="React ⚛️" style={{ top: '15%', left: '5%', animationDelay: '0s' }} />
        <FloatingSkill skill="Python 🐍" style={{ top: '30%', right: '5%', animationDelay: '0.5s' }} />
        <FloatingSkill skill="Figma 🎨" style={{ bottom: '25%', left: '8%', animationDelay: '1s' }} />
        <FloatingSkill skill="ML/AI 🤖" style={{ bottom: '35%', right: '8%', animationDelay: '1.5s' }} />

        <div className="relative z-10 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-brand-500/20 text-xs text-brand-400 font-medium mb-8">
            <span className="w-2 h-2 bg-brand-400 rounded-full animate-pulse" />
            Now with AI-powered matching & live video sessions
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-black mb-6 leading-tight tracking-tight">
            Exchange Skills,<br />
            <span className="text-gradient">Accelerate Growth</span>
          </h1>

          <p className="text-zinc-400 text-xl max-w-2xl mx-auto mb-4 leading-relaxed">
            Teach what you know. Learn what you want.<br />
            Connect with mentors worldwide through smart skill exchanges.
          </p>

          <div className="flex items-center justify-center gap-2 mb-10 text-lg text-zinc-300">
            <span>Trending:</span>
            <span key={currentSkill} className="text-gradient font-semibold animate-fade-in">
              {rotatingSkills[currentSkill]}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="btn-primary text-base px-8 py-3.5 shadow-glow-brand">
              Start Swapping for Free ✨
            </Link>
            <Link to="/login" className="btn-secondary text-base px-8 py-3.5">
              Sign In →
            </Link>
          </div>

          <p className="text-zinc-600 text-sm mt-6">No credit card required · Free forever for basic use</p>
        </div>
      </section>

      {/* ── STATS ─────────────────────────────────────────── */}
      <section className="px-6 md:px-16 py-16 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <div key={s.label} className="text-center animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="font-display text-3xl md:text-4xl font-black text-gradient mb-1">{s.value}</div>
              <div className="text-zinc-500 text-sm">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────── */}
      <section id="how" className="px-6 md:px-16 py-20 max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-4xl font-black mb-3">How It Works</h2>
          <p className="text-zinc-400 text-lg">Three simple steps to your first skill exchange</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: '01', icon: '📝', title: 'Create Your Profile', desc: 'List the skills you offer and the ones you want to learn. Add your experience level and bio.' },
            { step: '02', icon: '🎯', title: 'Get Matched', desc: 'Our AI finds the perfect partners for you. Browse suggestions or search by skill.' },
            { step: '03', icon: '🚀', title: 'Start Learning', desc: 'Send a swap request, schedule a video session, and begin your learning journey.' },
          ].map((step, i) => (
            <div key={step.step} className="card-gradient p-8 text-center relative overflow-hidden animate-slide-up" style={{ animationDelay: `${i * 150}ms` }}>
              <div className="absolute top-4 right-4 font-display text-5xl font-black text-zinc-800">{step.step}</div>
              <div className="text-5xl mb-4 relative z-10">{step.icon}</div>
              <h3 className="font-display text-xl font-bold mb-2 relative z-10">{step.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed relative z-10">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────── */}
      <section id="features" className="px-6 md:px-16 py-20 max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-4xl font-black mb-3">Everything You Need</h2>
          <p className="text-zinc-400 text-lg">A complete platform built for modern skill sharing</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <div key={f.title} className="card p-6 hover:border-zinc-600 transition-all duration-300 group animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300">{f.icon}</div>
              <h3 className="font-display font-semibold mb-2 text-sm">{f.title}</h3>
              <p className="text-zinc-500 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── SKILL CLOUD ───────────────────────────────────── */}
      <section className="px-6 md:px-16 py-16 max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="font-display text-3xl font-bold mb-2">Skills Being Exchanged Right Now</h2>
          <p className="text-zinc-400">Join thousands of learners across 140+ skill categories</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {skills.map((skill, i) => (
            <span key={skill}
              className="px-4 py-2 rounded-full border border-zinc-700 text-zinc-400 text-sm hover:border-brand-500/50 hover:text-brand-400 transition-all duration-300 cursor-pointer hover:scale-105"
              style={{ animationDelay: `${i * 50}ms` }}>
              {skill}
            </span>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────── */}
      <section id="testimonials" className="px-6 md:px-16 py-20 max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="font-display text-4xl font-black mb-3">Loved by Learners</h2>
          <p className="text-zinc-400">Real stories from our community</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div key={t.name} className="card p-6 animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="flex gap-0.5 mb-4">
                {[...Array(t.rating)].map((_, j) => <span key={j} className="text-gold-400 text-lg">★</span>)}
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed mb-5">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-bold text-zinc-900">
                  {t.avatar}
                </div>
                <div>
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-zinc-500 text-xs">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="px-6 md:px-16 py-24 max-w-4xl mx-auto text-center">
        <div className="card-gradient p-12 rounded-3xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-brand-500/5 to-accent-500/5" />
          <div className="relative z-10">
            <div className="text-5xl mb-4">🚀</div>
            <h2 className="font-display text-4xl md:text-5xl font-black mb-4">
              Ready to Start <span className="text-gradient">Learning?</span>
            </h2>
            <p className="text-zinc-400 text-lg mb-8 max-w-xl mx-auto">
              Join 12,000+ members exchanging skills every day. Create your profile in 2 minutes.
            </p>
            <Link to="/register" className="btn-primary text-lg px-10 py-4 shadow-glow-brand">
              Create Free Account ✨
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────── */}
      <footer className="border-t border-zinc-800 px-6 md:px-16 py-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-display font-black text-zinc-900 text-sm">S</div>
            <span className="font-display font-bold text-gradient">SkillSwap</span>
          </div>
          <p className="text-zinc-500 text-sm text-center">Built with ❤️ using MERN + Socket.io + Groq AI</p>
          <div className="flex gap-6 text-zinc-500 text-sm">
            <Link to="/register" className="hover:text-zinc-300 transition-colors">Sign Up</Link>
            <Link to="/login" className="hover:text-zinc-300 transition-colors">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
