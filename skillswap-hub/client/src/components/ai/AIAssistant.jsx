import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import api, { errMsg } from '../../services/api'

export default function AIAssistant({ onClose }) {
  const { user } = useSelector(s => s.auth)
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `Hi ${user?.name?.split(' ')[0] || 'there'}! 👋 I'm your AI learning assistant. I can help you with:\n\n• 🗺️ Skill roadmaps & learning paths\n• 🤝 Finding the right mentors\n• 💡 Personalized recommendations\n• 📊 Profile improvement tips\n\nWhat would you like to explore?` }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // The API key lives on the server (POST /api/ai/chat) – never in the browser bundle
  const send = async (override) => {
    const text = (override ?? input).trim()
    if (!text || loading) return
    const userMsg = { role: 'user', content: text }
    const history = [...messages, userMsg]
    setMessages(history)
    setInput('')
    setLoading(true)
    try {
      const { data } = await api.post('/ai/chat', { messages: history.slice(-8) })
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ ${errMsg(err, 'Connection error. Please try again.')}` }])
    } finally {
      setLoading(false)
    }
  }

  const quickPrompts = [
    '🗺️ Create my learning roadmap',
    '💡 Analyze my profile',
    '🤝 Help me find mentors',
    '📈 How to grow faster?',
  ]

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="card w-full max-w-lg flex flex-col h-[600px] max-h-[90vh] animate-scale-in shadow-card-hover">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-500 to-brand-500 flex items-center justify-center text-lg">🤖</div>
            <div>
              <h3 className="font-display font-semibold text-sm">AI Learning Assistant</h3>
              <p className="text-xs text-zinc-500">Personalised to your profile</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon">✕</button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto scroll-area p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-brand-500 text-zinc-900 font-medium rounded-br-sm'
                  : 'bg-surface-800 text-zinc-100 rounded-bl-sm border border-zinc-700'
              }`}>
                <pre className="whitespace-pre-wrap font-body">{msg.content}</pre>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-surface-800 rounded-2xl rounded-bl-sm px-4 py-3 border border-zinc-700">
                <div className="flex gap-1.5 items-center">
                  <div className="w-2 h-2 bg-accent-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-accent-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-accent-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick prompts */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2 flex-shrink-0">
            {quickPrompts.map(p => (
              <button key={p} onClick={() => send(p.replace(/^\S+\s/, ''))}
                className="filter-chip text-xs py-1.5 px-3">{p}</button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="px-4 py-4 border-t border-zinc-800 flex gap-3 flex-shrink-0">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            placeholder="Ask me anything about your learning journey..."
            className="input flex-1 text-xs"
          />
          <button onClick={() => send()} disabled={!input.trim() || loading} className="btn-accent px-4 py-2 disabled:opacity-50">
            ↑
          </button>
        </div>
      </div>
    </div>
  )
}
