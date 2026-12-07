import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../services/api'

const readUser = () => {
  try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
}
const persist = (user) => localStorage.setItem('user', JSON.stringify(user))

const user = readUser()
const token = localStorage.getItem('token')

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', credentials)
    localStorage.setItem('token', data.token)
    persist(data.user)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed')
  }
})

export const register = createAsyncThunk('auth/register', async (userData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', userData)
    localStorage.setItem('token', data.token)
    persist(data.user)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed')
  }
})

export const updateProfile = createAsyncThunk('auth/updateProfile', async (profileData, { rejectWithValue }) => {
  try {
    const { data } = await api.put('/users/profile', profileData)
    persist(data)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Update failed')
  }
})

// Re-sync the cached user with the server (fresh xp/badges/role, detects banned/deleted accounts)
export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/me')
    persist(data)
    return data
  } catch (err) {
    return rejectWithValue(err.response?.status)
  }
})

const clearSession = (state) => {
  state.user = null
  state.token = null
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: user || null, token: token || null, loading: false, error: null },
  reducers: {
    logout: clearSession,
    clearError: (state) => { state.error = null },
    setUser: (state, action) => { state.user = action.payload; persist(action.payload) },
    patchUser: (state, action) => {
      if (!state.user) return
      state.user = { ...state.user, ...action.payload }
      persist(state.user)
    },
    updateXP: (state, action) => {
      if (!state.user) return
      state.user.xp = action.payload.xp
      state.user.level = action.payload.level
      persist(state.user)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(login.rejected, (state, action) => { state.loading = false; state.error = action.payload })
      .addCase(register.pending, (state) => { state.loading = true; state.error = null })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(register.rejected, (state, action) => { state.loading = false; state.error = action.payload })
      .addCase(updateProfile.pending, (state) => { state.loading = true })
      .addCase(updateProfile.fulfilled, (state, action) => { state.loading = false; state.user = action.payload })
      .addCase(updateProfile.rejected, (state) => { state.loading = false })
      .addCase(fetchMe.fulfilled, (state, action) => { state.user = action.payload })
      .addCase(fetchMe.rejected, (state, action) => {
        // 401 = bad token, 403 = banned, 404 = deleted → drop the session
        if ([401, 403, 404].includes(action.payload)) clearSession(state)
      })
  },
})

export const { logout, clearError, setUser, patchUser, updateXP } = authSlice.actions
export default authSlice.reducer
