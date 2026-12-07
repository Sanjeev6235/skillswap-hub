import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

export default function UserCard({ user, onSwap, showMatchScore = false }) {
  const navigate = useNavigate()
  const onlineUsers = useSelector(state => state.chat.onlineUsers)
  const isOnline = onlineUsers.includes(user._id)

  const avatar = user.profilePic ? (
    <img src={user.profilePic} alt={user.name} className="w-12 h-12 avatar" />
  ) : (
    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold font-display text-lg">
      {user.name?.[0]?.toUpperCase()}
    </div>
  )

  return (
    <div className="card p-5 hover:border-zinc-600 transition-all duration-200 group">
      <div className="flex items-start gap-4">
        <div className="relative flex-shrink-0 cursor-pointer" onClick={() => navigate(`/users/${user._id}`)}>
          {avatar}
          {isOnline && <span className="dot-online" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-zinc-100 truncate cursor-pointer hover:text-brand-400 transition-colors"
              onClick={() => navigate(`/users/${user._id}`)}>
              {user.name}
            </h3>
            <span className="badge bg-zinc-800 text-zinc-400">{user.experienceLevel}</span>
            {showMatchScore && user.matchScore > 0 && (
              <span className="badge bg-brand-500/15 text-brand-400">
                {user.matchScore} match pts
              </span>
            )}
          </div>

          {user.bio && (
            <p className="text-zinc-500 text-xs mt-1 line-clamp-2">{user.bio}</p>
          )}

          {user.rating > 0 && (
            <div className="flex items-center gap-1 mt-1">
              <span className="text-yellow-400 text-xs">★</span>
              <span className="text-zinc-400 text-xs">{user.rating.toFixed(1)} ({user.ratingCount})</span>
            </div>
          )}

          {/* Skills offered */}
          {user.skillsOffered?.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-zinc-500 mb-1.5">Offers</p>
              <div className="flex flex-wrap gap-1.5">
                {user.skillsOffered.slice(0, 4).map(s => (
                  <span key={s} className="skill-tag-offer text-xs">{s}</span>
                ))}
                {user.skillsOffered.length > 4 && (
                  <span className="skill-tag bg-zinc-800 text-zinc-400">+{user.skillsOffered.length - 4}</span>
                )}
              </div>
            </div>
          )}

          {/* Skills wanted */}
          {user.skillsWanted?.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-zinc-500 mb-1.5">Wants</p>
              <div className="flex flex-wrap gap-1.5">
                {user.skillsWanted.slice(0, 4).map(s => (
                  <span key={s} className="skill-tag-want text-xs">{s}</span>
                ))}
                {user.skillsWanted.length > 4 && (
                  <span className="skill-tag bg-zinc-800 text-zinc-400">+{user.skillsWanted.length - 4}</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-2 mt-4 pt-4 border-t border-zinc-800">
        <button onClick={() => navigate(`/users/${user._id}`)} className="btn-ghost flex-1 text-xs">
          View Profile
        </button>
        {onSwap && (
          <button onClick={() => onSwap(user)} className="btn-primary flex-1 text-xs py-2">
            Request Swap 🤝
          </button>
        )}
      </div>
    </div>
  )
}
