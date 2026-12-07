import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { setMessages, addMessage, setConversations, setActiveConversation } from '../store/chatSlice'
import { getSocket } from '../services/socket'
import api, { errMsg } from '../services/api'
import { format, isToday, isYesterday } from 'date-fns'
import toast from 'react-hot-toast'
import Avatar from '../components/common/Avatar'

function formatMsgTime(date) {
  const d = new Date(date)
  if (isNaN(d)) return ''
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

export default function ChatPage() {
  const { userId } = useParams()
  const { user } = useSelector(state => state.auth)
  const { messages, conversations, onlineUsers, typingUsers } = useSelector(state => state.chat)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [activePartner, setActivePartner] = useState(null)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const messagesEndRef = useRef(null)
  const typingTimeout = useRef(null)
  const lastMsgId = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/conversations')
      dispatch(setConversations(data))
    } catch { /* sidebar just stays as is */ }
  }, [dispatch])

  useEffect(() => { loadConversations() }, [loadConversations])

  // Tell the socket hook which thread is open, so only its messages are appended live
  useEffect(() => {
    dispatch(setActiveConversation(userId || null))
    return () => { dispatch(setActiveConversation(null)) }
  }, [userId, dispatch])

  // Load the thread + partner whenever the selected user changes
  useEffect(() => {
    setBlocked(false)
    setActivePartner(null)
    if (!userId) { dispatch(setMessages([])); return }

    let cancelled = false
    const load = async () => {
      setLoadingMsgs(true)
      try {
        const [{ data: msgs }, { data: partner }] = await Promise.all([
          api.get(`/messages/${userId}`),
          api.get(`/users/${userId}`),
        ])
        if (cancelled) return
        dispatch(setMessages(msgs))
        setActivePartner(partner)
        loadConversations() // refresh unread counters
      } catch (err) {
        if (cancelled) return
        dispatch(setMessages([]))
        toast.error(errMsg(err, 'Failed to load conversation'))
      } finally { if (!cancelled) setLoadingMsgs(false) }
    }
    load()
    return () => { cancelled = true }
  }, [userId, dispatch, loadConversations])

  // Incoming message in the open thread → mark as read + refresh sidebar
  useEffect(() => {
    const last = messages[messages.length - 1]
    if (!last || last._id === lastMsgId.current) return
    lastMsgId.current = last._id
    if (String(last.senderId) === userId) {
      api.get(`/messages/${userId}?limit=1`).then(loadConversations).catch(() => {})
    }
  }, [messages, userId, loadConversations])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || !userId || sending) return
    setSending(true)
    try {
      const { data: msg } = await api.post('/messages', { receiverId: userId, message: text })
      dispatch(addMessage(msg))
      getSocket()?.emit('stop-typing', { receiverId: userId })
      setInput('')
      loadConversations()
    } catch (err) {
      if (err.response?.status === 403) setBlocked(true)
      toast.error(errMsg(err, 'Failed to send'))
    } finally { setSending(false) }
  }

  const handleTyping = useCallback((e) => {
    setInput(e.target.value)
    const socket = getSocket()
    if (!socket || !userId) return
    socket.emit('typing', { receiverId: userId })
    clearTimeout(typingTimeout.current)
    typingTimeout.current = setTimeout(() => socket.emit('stop-typing', { receiverId: userId }), 2000)
  }, [userId])

  useEffect(() => () => clearTimeout(typingTimeout.current), [])

  const isPartnerTyping = typingUsers.includes(userId)
  const isPartnerOnline = onlineUsers.includes(userId)

  return (
    <div className="flex h-[calc(100vh-57px)] md:h-[calc(100vh-57px)]">
      {/* Conversation list */}
      <div className={`${userId ? 'hidden md:flex' : 'flex'} w-full md:w-72 flex-col border-r border-zinc-800 bg-surface-900`}>
        <div className="p-4 border-b border-zinc-800">
          <h2 className="font-display font-semibold">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-4xl mb-3">💬</div>
              <p className="text-zinc-500 text-sm">No conversations yet.</p>
              <p className="text-zinc-600 text-xs mt-1">Accept a swap to start chatting!</p>
            </div>
          ) : (
            conversations.map(conv => (
              <div key={conv.partner._id}
                onClick={() => navigate(`/chat/${conv.partner._id}`)}
                className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-surface-800 transition-colors border-b border-zinc-800/60 ${
                  userId === conv.partner._id ? 'bg-brand-500/5 border-l-2 border-l-brand-500' : ''
                }`}>
                <div className="relative flex-shrink-0">
                  <Avatar user={conv.partner} size="sm" />
                  {onlineUsers.includes(conv.partner._id) && <span className="dot-online" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-zinc-100 truncate">{conv.partner.name}</p>
                    {conv.lastMessage && <p className="text-xs text-zinc-600">{formatMsgTime(conv.lastMessage.createdAt)}</p>}
                  </div>
                  <p className="text-xs text-zinc-500 truncate">
                    {conv.lastMessage
                      ? <>{String(conv.lastMessage.senderId) === user?._id ? 'You: ' : ''}{conv.lastMessage.message}</>
                      : 'Say hello 👋'}
                  </p>
                </div>
                {conv.unreadCount > 0 && userId !== conv.partner._id && (
                  <span className="bg-brand-500 text-zinc-900 text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className={`${!userId ? 'hidden md:flex' : 'flex'} flex-1 flex-col min-w-0`}>
        {!userId ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl mb-4">💬</div>
              <p className="text-zinc-400 font-display text-xl font-semibold">Select a conversation</p>
              <p className="text-zinc-600 text-sm mt-2">Choose from your active swaps</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 bg-surface-900">
              <button onClick={() => navigate('/chat')} className="md:hidden btn-ghost p-2 mr-1" aria-label="Back">←</button>
              {activePartner && (
                <>
                  <div className="relative cursor-pointer" onClick={() => navigate(`/users/${userId}`)}>
                    <Avatar user={activePartner} size="md" />
                    {isPartnerOnline && <span className="dot-online" />}
                  </div>
                  <div>
                    <p className="font-medium text-zinc-100">{activePartner.name}</p>
                    <p className="text-xs text-zinc-500">{isPartnerOnline ? '🟢 Online' : 'Offline'}</p>
                  </div>
                </>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingMsgs ? (
                <div className="flex justify-center py-10">
                  <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-4xl mb-3">👋</div>
                  <p className="text-zinc-400">Start your skill exchange conversation!</p>
                  {blocked && <p className="text-zinc-600 text-xs mt-2">You can chat once a swap with this person is accepted.</p>}
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMine = String(msg.senderId?._id || msg.senderId) === user?._id
                  return (
                    <div key={msg._id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                      <div className={isMine ? 'message-bubble-sent' : 'message-bubble-received'}>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.message}</p>
                        <p className={`text-xs mt-1 ${isMine ? 'text-zinc-700' : 'text-zinc-500'}`}>
                          {format(new Date(msg.createdAt || Date.now()), 'HH:mm')}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}

              {isPartnerTyping && (
                <div className="flex justify-start animate-fade-in">
                  <div className="message-bubble-received flex items-center gap-1 py-3">
                    {[0, 150, 300].map(d => (
                      <span key={d} className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-4 border-t border-zinc-800 bg-surface-900 flex gap-3">
              <input className="input flex-1" placeholder="Type a message..." value={input}
                onChange={handleTyping} maxLength={2000} autoFocus />
              <button type="submit" disabled={!input.trim() || sending} className="btn-primary px-5 py-2.5 flex-shrink-0">
                {sending ? '…' : '→'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
