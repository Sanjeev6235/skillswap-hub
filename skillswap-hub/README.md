# 🚀 SkillSwap Hub

A skill-exchange & mentorship platform built with **React + Vite, Node/Express, MongoDB and Socket.io**: swap requests, real-time chat, session booking (with Jitsi video rooms), XP / badges / leaderboard, forum, portfolio, notifications, admin panel and an AI learning assistant.

## Quick start (local)

Requirements: Node 18+ and MongoDB (local or Atlas).

```bash
npm install                       # root helper (concurrently)
npm run install:all               # server + client deps
cp server/.env.example server/.env   # then edit MONGO_URI / JWT_SECRET
npm run seed                      # optional demo data
npm run dev                       # API :5000 + client :5173
```

Open http://localhost:5173. Demo logins (after seeding), password `password123`:
`admin@skillswap.com` (admin) · `priya@example.com` · `suresh@example.com` …

## Production

```bash
npm run deploy:build   # installs deps + builds client/dist
NODE_ENV=production npm start
```

The Express server serves the API, the websocket and the built React app from one origin – no CORS or proxy setup needed. See **[DEPLOYMENT.md](DEPLOYMENT.md)** for Render / Docker / VPS instructions.

## Environment variables (server/.env)

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | ≥ 32 random chars (server refuses weak/placeholder secrets in production) |
| `NODE_ENV` | | `production` on the server |
| `PORT` | | default 5000 (platforms set it automatically) |
| `CLIENT_URL` | | only if the frontend is hosted on another origin (comma-separated list) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | | creates (or promotes) an admin account on boot |
| `GROQ_API_KEY` / `GROQ_MODEL` | | enables the LLM-backed AI assistant. Without a key it uses built-in tips |
| `LAUNCH_DATE` | | ISO date; users joining within 30 days earn the *Early Bird* badge |

The client needs **no** env vars when served by the Express server.

## Project layout

```
client/   React app (Vite, Tailwind, Redux Toolkit, route-level code splitting)
server/   Express API, Mongoose models, Socket.io handlers, seed script
```

API overview: `/api/auth`, `/api/users`, `/api/swaps`, `/api/messages`, `/api/notifications`, `/api/reviews`, `/api/sessions`, `/api/forum`, `/api/ai`, `/api/health`.
