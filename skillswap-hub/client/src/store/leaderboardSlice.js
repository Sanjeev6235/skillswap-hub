import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../services/api'

export const fetchLeaderboard = createAsyncThunk(
  'leaderboard/fetch',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { page = 1, limit = 20, search = '', skill = '' } = params
      const query = new URLSearchParams({ page, limit })
      if (search) query.set('search', search)
      if (skill)  query.set('skill',  skill)
      const { data } = await api.get(`/users/leaderboard?${query}`)
      return data
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load leaderboard')
    }
  }
)

const leaderboardSlice = createSlice({
  name: 'leaderboard',
  initialState: {
    users:      [],
    pagination: { total: 0, page: 1, limit: 20, pages: 1 },
    loading:    false,
    error:      null,
  },
  reducers: {
    clearLeaderboard: (state) => {
      state.users  = []
      state.error  = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeaderboard.pending,   (state) => { state.loading = true;  state.error = null })
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.loading    = false
        state.users      = action.payload.users
        state.pagination = action.payload.pagination
      })
      .addCase(fetchLeaderboard.rejected,  (state, action) => {
        state.loading = false
        state.error   = action.payload
      })
  },
})

export const { clearLeaderboard } = leaderboardSlice.actions
export default leaderboardSlice.reducer
