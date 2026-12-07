import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from './context/ThemeContext'
import { NotificationProvider } from './context/NotificationContext'
import { useSocket } from './hooks/useSocket'
import { fetchMe } from './store/authSlice'
import Layout from './components/layout/Layout'
import ErrorBoundary from './components/common/ErrorBoundary'

// Route-level code splitting keeps the first load small
const LandingPage = lazy(() => import('./pages/LandingPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const EditProfilePage = lazy(() => import('./pages/EditProfilePage'))
const ExplorePage = lazy(() => import('./pages/ExplorePage'))
const SwapsPage = lazy(() => import('./pages/SwapsPage'))
const ChatPage = lazy(() => import('./pages/ChatPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const BookmarksPage = lazy(() => import('./pages/BookmarksPage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))
const ForumPage = lazy(() => import('./pages/ForumPage'))
const ForumPostPage = lazy(() => import('./pages/ForumPostPage'))
const SessionsPage = lazy(() => import('./pages/SessionsPage'))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'))
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'))
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'))

const Spinner = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
  </div>
)

const isAdminUser = (u) => !!(u?.isAdmin || u?.role === 'admin')

const ProtectedRoute = ({ children }) => {
  const { token } = useSelector(state => state.auth)
  return token ? children : <Navigate to="/login" replace />
}

const AdminRoute = ({ children }) => {
  const { token, user } = useSelector(state => state.auth)
  if (!token) return <Navigate to="/login" replace />
  if (!isAdminUser(user)) return <Navigate to="/dashboard" replace />
  return children
}

const PublicRoute = ({ children }) => {
  const { token } = useSelector(state => state.auth)
  return token ? <Navigate to="/dashboard" replace /> : children
}

function AppContent() {
  const dispatch = useDispatch()
  const token = useSelector(state => state.auth.token)
  useSocket()

  // Refresh the cached user (xp, badges, admin flag…) whenever a session starts
  useEffect(() => { if (token) dispatch(fetchMe()) }, [token, dispatch])

  return (
    <ErrorBoundary>
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/edit" element={<EditProfilePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/swaps" element={<SwapsPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:userId" element={<ChatPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/users/:id" element={<UserProfilePage />} />
            <Route path="/bookmarks" element={<BookmarksPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/forum" element={<ForumPage />} />
            <Route path="/forum/:postId" element={<ForumPostPage />} />
            <Route path="/sessions" element={<SessionsPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
          </Route>
          <Route path="/admin" element={<AdminRoute><Layout /></AdminRoute>}>
            <Route index element={<AdminPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <NotificationProvider>
          <AppContent />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#27272a', color: '#fafafa', border: '1px solid #3f3f46',
                borderRadius: '12px', fontFamily: 'DM Sans, sans-serif', fontSize: '14px',
              },
              success: { iconTheme: { primary: '#22c55e', secondary: '#09090b' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#09090b' } },
            }}
          />
        </NotificationProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
