/** Turn "github.com/me" or "https://github.com/me" into a safe absolute http(s) URL ('' if unusable). */
export function toUrl(value) {
  if (!value || typeof value !== 'string') return ''
  const v = value.trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '' // javascript:, data:, mailto: …
  return `https://${v}`
}
