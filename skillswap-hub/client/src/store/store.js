import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import chatReducer from './chatSlice'
import leaderboardReducer from './leaderboardSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    leaderboard: leaderboardReducer,
  },
})
