# Deployment guide

The app is a **single Node service** (API + websocket + static React build) plus **MongoDB**.

## 1. MongoDB Atlas (free)
1. Create a cluster at https://cloud.mongodb.com → *Database Access*: add a user → *Network Access*: allow `0.0.0.0/0` (or your host's IPs).
2. Copy the connection string: `mongodb+srv://USER:PASS@cluster.mongodb.net/skillup?retryWrites=true&w=majority`

## 2a. Render (easiest)
1. Push this repo to GitHub.
2. Render → **New → Blueprint** → select the repo (uses `render.yaml`).
3. Fill in `MONGO_URI` (and optionally `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GROQ_API_KEY`). `JWT_SECRET` is generated for you.
4. Deploy. Health check: `/api/health`. Log in with your admin credentials.

> Free Render instances sleep when idle; the first request after a pause takes ~30 s.

## 2b. Docker (any host: Railway, Fly.io, VPS…)
```bash
docker build -t skillswap-hub .
docker run -p 5000:5000 \
  -e MONGO_URI="mongodb+srv://…" \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD='a-strong-password' \
  skillswap-hub
```

## 2c. Plain VPS
```bash
git clone <repo> && cd skillswap-hub
npm run deploy:build
cp server/.env.example server/.env && nano server/.env   # NODE_ENV=production, MONGO_URI, JWT_SECRET
npm i -g pm2 && pm2 start server/server.js --name skillswap
```
Put nginx/Caddy in front for HTTPS and **forward websocket upgrades** (`Upgrade`/`Connection` headers) for `/socket.io`.

## Demo data (optional)
`MONGO_URI=… node server/seed.js` adds demo users (password `password123`). Remove with `node server/seed.js --clear`. Never run it on a database holding real users' demo emails you care about – it only touches the seeded addresses, but demo accounts have a known password.

## Checklist before going live
- [ ] `JWT_SECRET` is a unique random value (server exits otherwise)
- [ ] Atlas user has a strong password; network access restricted if possible
- [ ] `ADMIN_PASSWORD` set, then you can remove it from env (it is only used on first creation)
- [ ] HTTPS enabled (Render/Railway/Fly do this automatically)
- [ ] Do **not** seed demo data in production
