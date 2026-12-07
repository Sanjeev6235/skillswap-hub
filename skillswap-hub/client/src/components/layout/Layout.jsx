import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { useState } from 'react'
import { logout } from '../../store/authSlice'
import { xpProgress } from '../../utils/xp'
import Avatar from '../common/Avatar'
import { disconnectSocket } from '../../services/socket'
import { useTheme } from '../../context/ThemeContext'
import { useNotifications } from '../../context/NotificationContext'
import NotificationDropdown from '../common/NotificationDropdown'
import AIAssistant from '../ai/AIAssistant'

const navItems = [
  { to: '/dashboard', icon: '⚡', label: 'Dashboard' },
  { to: '/explore', icon: '🔍', label: 'Explore' },
  { to: '/swaps', icon: '🤝', label: 'Swaps' },
  { to: '/sessions', icon: '📅', label: 'Sessions' },
  { to: '/chat', icon: '💬', label: 'Messages' },
  { to: '/forum', icon: '🗣️', label: 'Forum' },
  { to: '/leaderboard', icon: '🏆', label: 'Leaderboard' },
  { to: '/achievements', icon: '🎖️', label: 'Achievements' },
  { to: '/portfolio', icon: '📂', label: 'Portfolio' },
  { to: '/analytics', icon: '📊', label: 'Analytics' },
  { to: '/bookmarks', icon: '🔖', label: 'Bookmarks' },
]

export default function Layout() {
  const { user } = useSelector(state => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { theme, toggle: toggleTheme } = useTheme()
  const { unreadCount } = useNotifications()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  const handleLogout = () => {
    disconnectSocket()
    dispatch(logout())
    navigate('/login')
  }

  // Real XP / level from the server (kept fresh by socket `xp_update` events)
  const xp = user?.xp || 0
  const { level, pct: xpPct } = xpProgress(xp)
  const isAdmin = !!(user?.isAdmin || user?.role === 'admin')

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-display font-black text-zinc-900 text-sm shadow-glow-brand">S</div>
          <div>
            <span className="font-display font-bold text-lg text-gradient">SkillSwap</span>
            <p className="text-zinc-600 text-xs">Exchange & Grow</p>
          </div>
        </div>
      </div>

      {/* User XP Bar */}
      <div className="px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-zinc-400 font-medium">Level {level}</span>
          <span className="text-xs text-zinc-500">{xp} XP</span>
        </div>
        <div className="xp-bar">
          <div className="xp-fill" style={{ width: `${xpPct}%` }} />
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
        {isAdmin && (
          <NavLink to="/admin" onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="text-base">🛡️</span>
            <span>Admin</span>
          </NavLink>
        )}
      </nav>

      {/* Bottom section */}
      <div className="px-3 py-3 border-t border-zinc-800 space-y-2">
        {/* Theme toggle */}
        <button onClick={toggleTheme} className="sidebar-link w-full">
          <span>{theme === 'dark' ? '🌙' : '☀️'}</span>
          <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          <div className={`ml-auto w-10 h-5 rounded-full transition-colors duration-300 flex items-center px-0.5 ${theme === 'dark' ? 'bg-brand-500' : 'bg-zinc-600'}`}>
            <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${theme === 'dark' ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </button>

        {/* AI Assistant btn */}
        <button onClick={() => setAiOpen(true)} className="sidebar-link w-full text-accent-400 hover:text-accent-300 hover:bg-accent-500/10">
          <span>🤖</span>
          <span>AI Assistant</span>
          <span className="ml-auto text-xs bg-accent-500/20 text-accent-400 px-1.5 py-0.5 rounded">AI</span>
        </button>

        {/* Profile link */}
        <NavLink to="/profile" onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-800 transition-colors group">
          <div className="relative flex-shrink-0">
            <Avatar user={user} size="sm" />
            <span className="dot-online" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-100 truncate">{user?.name}</p>
            <p className="text-xs text-zinc-500 truncate">{user?.experienceLevel} · Lv.{level}</p>
          </div>
        </NavLink>
        <button onClick={handleLogout} className="btn-ghost w-full text-zinc-500 hover:text-red-400 text-xs">
          Sign out →
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-surface-950 overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 flex-col bg-surface-900 border-r border-zinc-800 flex-shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 h-full bg-surface-900 border-r border-zinc-800 flex flex-col animate-slide-in-right">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile topbar */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-surface-900/80 backdrop-blur-md border-b border-zinc-800 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="btn-icon">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-display font-bold text-gradient">SkillSwap</span>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="btn-icon relative">
                🔔
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-500 text-zinc-900 text-xs font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && <NotificationDropdown onClose={() => setNotifOpen(false)} />}
            </div>
          </div>
        </header>

        {/* Desktop topbar */}
        <header className="hidden md:flex items-center justify-end gap-3 px-6 py-3 bg-surface-900/60 backdrop-blur-md border-b border-zinc-800 sticky top-0 z-30">
          <div className="relative">
            <button onClick={() => setNotifOpen(!notifOpen)} className="btn-icon relative">
              🔔
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-500 text-zinc-900 text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && <NotificationDropdown onClose={() => setNotifOpen(false)} />}
          </div>
          <button onClick={toggleTheme} className="btn-icon">
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* AI Assistant Modal */}
      {aiOpen && <AIAssistant onClose={() => setAiOpen(false)} />}
    </div>
  )
}
