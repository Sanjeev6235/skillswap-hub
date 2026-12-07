// Keep in sync with XP_LEVELS in server/models/User.js
export const XP_LEVELS = [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7500]

/** Progress info for a given XP total */
export function xpProgress(xp = 0) {
  let idx = 0
  for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
    if (xp >= XP_LEVELS[i]) { idx = i; break }
  }
  const level = idx + 1
  const current = XP_LEVELS[idx]
  const next = XP_LEVELS[idx + 1] ?? null
  const pct = next == null ? 100 : Math.min(100, ((xp - current) / (next - current)) * 100)
  return { level, current, next, pct, toNext: next == null ? 0 : next - xp }
}
