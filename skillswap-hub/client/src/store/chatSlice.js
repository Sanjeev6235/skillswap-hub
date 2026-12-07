import { createSlice } from '@reduxjs/toolkit'

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    activeConversation: null,
    messages: [],
    conversations: [],
    onlineUsers: [],
    typingUsers: [],
    unreadMessages: 0,
  },
  reducers: {
    setActiveConversation: (state, action) => { state.activeConversation = action.payload },
    setMessages: (state, action) => { state.messages = action.payload },
    addMessage: (state, action) => {
      // ignore duplicates (same message delivered by REST response + socket)
      if (action.payload?._id && state.messages.some(m => m._id === action.payload._id)) return
      state.messages.push(action.payload)
    },
    setConversations: (state, action) => { state.conversations = action.payload },
    setOnlineUsers: (state, action) => { state.onlineUsers = action.payload },
    addOnlineUser: (state, action) => {
      if (!state.onlineUsers.includes(action.payload)) state.onlineUsers.push(action.payload)
    },
    removeOnlineUser: (state, action) => {
      state.onlineUsers = state.onlineUsers.filter(id => id !== action.payload)
    },
    setTyping: (state, action) => {
      if (!state.typingUsers.includes(action.payload)) state.typingUsers.push(action.payload)
    },
    clearTyping: (state, action) => {
      state.typingUsers = state.typingUsers.filter(id => id !== action.payload)
    },
    resetChat: () => chatSlice.getInitialState(),
  },
})

export const {
  setActiveConversation, setMessages, addMessage, setConversations,
  setOnlineUsers, addOnlineUser, removeOnlineUser, setTyping, clearTyping, resetChat,
} = chatSlice.actions
export default chatSlice.reducer
