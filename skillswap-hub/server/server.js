const path = require('path');
const fs = require('fs');
require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const bootstrapAdmin = require('./utils/bootstrapAdmin');
const { initSocket } = require('./sockets/socketHandler');

const isProd = process.env.NODE_ENV === 'production';

// ── Environment validation ────────────────────────────────────────────────────
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('❌ JWT_SECRET is missing or too short (use at least 32 random characters).');
  process.exit(1);
}
if (isProd && /change_this|your_super_secret/i.test(process.env.JWT_SECRET)) {
  console.error('❌ Refusing to start in production with the placeholder JWT_SECRET.');
  process.exit(1);
}

const app = express();
const server = http.createServer(app);

// Needed so rate-limiting / req.protocol work behind Render, Railway, Heroku, nginx…
app.set('trust proxy', 1);

// ── CORS (shared by Express + Socket.io) ──────────────────────────────────────
// CLIENT_URL may hold several comma-separated origins. The server's own origin is
// always allowed, so a single-service deployment needs no extra configuration.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);

const originAllowed = (origin, host) => {
  if (!origin) return true; // same-origin / curl / server-to-server
  const clean = origin.replace(/\/$/, '');
  if (allowedOrigins.includes(clean)) return true;
  try { return new URL(clean).host === host; } catch { return false; }
};

const io = new Server(server, {
  cors: { origin: true, methods: ['GET', 'POST'], credentials: true },
  allowRequest: (req, cb) => cb(null, originAllowed(req.headers.origin, req.headers.host)),
});
app.set('io', io);
initSocket(io);

// ── Security & performance middleware ─────────────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://api.fontshare.com'],
      'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdn.fontshare.com'],
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      'connect-src': ["'self'", 'ws:', 'wss:', ...allowedOrigins],
      'frame-ancestors': ["'none'"],
      'upgrade-insecure-requests': null,
    },
  },
}));
app.use(compression());
app.use(cors((req, cb) => cb(null, {
  origin: originAllowed(req.headers.origin, req.headers.host),
  credentials: true,
})));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 30, skipSuccessfulRequests: true,
  standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many auth attempts, please try again later.' },
});
app.use('/api', apiLimiter);

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date(), uptime: process.uptime() }));

app.use('/api/auth',          authLimiter, require('./routes/auth'));
app.use('/api/users',         require('./routes/users'));
app.use('/api/swaps',         require('./routes/swaps'));
app.use('/api/messages',      require('./routes/messages'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/reviews',       require('./routes/reviewRoutes'));
app.use('/api/sessions',      require('./routes/sessionRoutes'));
app.use('/api/forum',         require('./routes/forumRoutes'));
app.use('/api/ai',            require('./routes/aiRoutes'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// ── Serve the built React app (single-service deployment) ─────────────────────
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, {
    index: false,
    setHeaders: (res, file) => {
      // hashed assets are immutable; index.html must always be revalidated
      if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  }));
  app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log('📦 Serving client build from', clientDist);
}

// ── Error handler ─────────────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err.stack || err);
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large' });
  if (err instanceof SyntaxError && err.status === 400) return res.status(400).json({ message: 'Invalid JSON body' });
  res.status(err.statusCode || err.status || 500).json({
    message: isProd && !(err.statusCode || err.status) ? 'Internal Server Error' : err.message || 'Internal Server Error',
    ...(!isProd && { stack: err.stack }),
  });
});

// ── Boot ──────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    await bootstrapAdmin();
  } catch (err) {
    console.error(`❌ Startup failed: ${err.message}`);
    process.exit(1);
  }
  server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`));
}

const shutdown = (signal) => {
  console.log(`\n${signal} received – shutting down…`);
  io.close();
  server.close(() => require('mongoose').connection.close(false).then(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));

start();
