import { useEffect } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { initSocket, disconnectSocket, getSocket } from '../services/socket'
import {
  setOnlineUsers, addOnlineUser, removeOnlineUser, addMessage, setTyping, clearTyping, resetChat,
} from '../store/chatSlice'
import { updateXP } from '../store/authSlice'
import toast from 'react-hot-toast'

export const useSocket = () => {
  const dispatch = useDispatch()
  const store = useStore()
  const token = useSelector(state => state.auth.token)
  const userId = useSelector(state => state.auth.user?._id)

  useEffect(() => {
    if (!token || !userId) {
      disconnectSocket()
      dispatch(resetChat())
      return
    }

    const socket = initSocket(token)

    const onNewMessage = (msg) => {
      // Only append to the open thread; other conversations just refresh via the unread counter
      const active = store.getState().chat.activeConversation
      if (active && String(msg.senderId) === active) dispatch(addMessage(msg))
    }
    const onXp = (data) => {
      dispatch(updateXP({ xp: data.xp, level: data.level }))
      toast.success(
        `+${data.gained} XP — ${String(data.reason).replace(/^badge:/, 'badge ').replace(/_/g, ' ')}${data.levelUp ? ` 🎉 Level Up! Now Level ${data.level}` : ''}`,
        { icon: '⭐', duration: data.levelUp ? 5000 : 3000 }
      )
    }

    socket.on('online-users', (users) => dispatch(setOnlineUsers(users)))
    socket.on('user-online', ({ userId: id }) => dispatch(addOnlineUser(id)))
    socket.on('user-offline', ({ userId: id }) => dispatch(removeOnlineUser(id)))
    socket.on('new-message', onNewMessage)
    socket.on('user-typing', ({ senderId }) => dispatch(setTyping(senderId)))
    socket.on('user-stop-typing', ({ senderId }) => dispatch(clearTyping(senderId)))
    socket.on('xp_update', onXp)

    return () => {
      socket.off('online-users')
      socket.off('user-online')
      socket.off('user-offline')
      socket.off('new-message', onNewMessage)
      socket.off('user-typing')
      socket.off('user-stop-typing')
      socket.off('xp_update', onXp)
    }
  }, [token, userId, dispatch, store])

  return getSocket()
}
