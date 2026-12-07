const SIZES = { xs: 'w-7 h-7 text-xs', sm: 'w-8 h-8 text-sm', md: 'w-10 h-10 text-base', lg: 'w-12 h-12 text-lg', xl: 'w-20 h-20 text-2xl' }

/** Round avatar: image if available, otherwise gradient with the first initial */
export default function Avatar({ user, size = 'md', className = '' }) {
  const dim = SIZES[size] || SIZES.md
  if (user?.profilePic) {
    return <img src={user.profilePic} alt="" className={`${dim.split(' ').slice(0, 2).join(' ')} avatar ${className}`} />
  }
  return (
    <div className={`${dim} rounded-full bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-zinc-900 font-bold flex-shrink-0 ${className}`}>
      {user?.name?.[0]?.toUpperCase() || '?'}
    </div>
  )
}
