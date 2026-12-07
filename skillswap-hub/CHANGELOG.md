# v2.1 – stabilisation & deployment release

## Bugs fixed
**Security**
- API returned password-reset/refresh tokens, emails and other private fields of *every* user in search/suggestions/profile endpoints → strict public projections.
- Regex injection / ReDoS in all search endpoints; `javascript:` URLs accepted in profile/portfolio links; unvalidated ObjectIds caused 500s.
- Any user could mark *another user's* notification as read; forum likes were unlimited and unauthenticated; session `PUT` let users set arbitrary status/dates (XP farming).
- Groq API key was bundled into the browser → AI now proxied through the server (`/api/ai`), rate-limited.
- Platform-wide analytics were exposed to non-admins.

**Functional**
- **Seeded users could not log in** (password was hashed twice). Seed no longer wipes the whole database.
- Duplicate chat messages / messages leaking into the wrong open conversation; Socket.io created duplicate connections (StrictMode) and multi-tab presence broke.
- Real-time notifications crashed the UI (`Invalid time value`) because only `{type}` was pushed; Notifications page read a non-existent `content` field.
- Bookmarks used `PUT` while the API expects `POST`; bookmark button was commented out.
- Explore filters (availability, min rating) were ignored by the server; "online only" refetched on every presence change.
- Forum (list, like, create, post page, comments) was entirely mock data → wired to the API. Portfolio and badges were client-only/fake → persisted & awarded server-side.
- Swaps: no completed tab, couldn't rate completed swaps, rating could be submitted repeatedly and corrupted averages, no way to withdraw a request.
- Duplicate toasts on login; two `<Toaster>`s; stale cached user (admin flag/XP) → `/auth/me` refresh on start; mock XP in sidebar/profile.
- Profile views spammed XP + notifications and chat page triggered them; XP for skills mis-counted.
- Light theme left the shell dark.

## Enhancements
- Single-service production build (Express serves the React app), Helmet + CSP, compression, configurable CORS, graceful shutdown, env validation, admin bootstrap via env.
- Route-level code splitting (main bundle 487 kB → 326 kB), error boundary, shared Avatar/XP helpers.
- Session booking uses a swap-partner picker (+ `?mentor=` deep link) and a one-click Jitsi video room.
- Real AI profile analysis (scores + suggestions) with optional LLM summary.
- Swap-backed reviews, one per swap; conversations list includes partners with no messages yet.
- Dockerfile, `render.yaml`, `.gitignore`, deployment guide.
