import { useEffect, useState } from 'react'
import api from '../services/api'
import UserCard from '../components/common/UserCard'
import SwapRequestModal from '../components/swap/SwapRequestModal'
import toast from 'react-hot-toast'

export default function BookmarksPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [swapTarget, setSwapTarget] = useState(null)

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/users/bookmarks')
        setUsers(data)
      } catch { toast.error('Failed to load bookmarks') }
      finally { setLoading(false) }
    }
    fetch()
  }, [])

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold">Bookmarks</h1>
        <p className="text-zinc-400 mt-1">People you've saved</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-20 card">
          <div className="text-5xl mb-4">🔖</div>
          <p className="text-zinc-400">No bookmarks yet</p>
          <p className="text-zinc-600 text-sm mt-1">Bookmark users from their profiles</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {users.map((u, i) => (
            <div key={u._id} className="animate-slide-up" style={{ animationDelay: `${i * 50}ms` }}>
              <UserCard user={u} onSwap={setSwapTarget} />
            </div>
          ))}
        </div>
      )}

      {swapTarget && (
        <SwapRequestModal targetUser={swapTarget} onClose={() => setSwapTarget(null)} />
      )}
    </div>
  )
}
