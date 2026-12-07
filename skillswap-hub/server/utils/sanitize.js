// Small input-sanitising helpers shared by controllers

/** Trim, drop empties, de-duplicate (case-insensitive), cap count and length. */
function cleanList(input, { max = 30, maxLen = 40 } = {}) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const v = raw.trim().slice(0, maxLen);
    const k = v.toLowerCase();
    if (!v || seen.has(k)) continue;
    seen.add(k);
    out.push(v);
    if (out.length >= max) break;
  }
  return out;
}

/** Allow only http(s) links or scheme-less hosts (e.g. "github.com/me"); blocks javascript:/data: etc. */
function safeUrl(input, maxLen = 300) {
  if (typeof input !== 'string') return '';
  const v = input.trim().slice(0, maxLen);
  if (!v) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^https?:\/\//i.test(v)) return '';
  return v;
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

module.exports = { cleanList, safeUrl, str };
