const path = require('path');
// Load server/.env no matter which directory the process is started from.
// In production the host injects env vars instead (no .env file needed).
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const http = require('http');
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const { Server } = require('socket.io');

const { connectDb } = require('./db');
const { requireUnlock } = require('./middleware/auth');
const tg = require('./telegram/manager');

const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/accounts');
const chatRoutes = require('./routes/chats');
const settingsRoutes = require('./routes/settings');

const PORT = parseInt(process.env.PORT, 10) || 4000;
const CORS_ORIGIN = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim());

async function main() {
  await connectDb();

  const app = express();
  // Hosts (Fly, Render, etc.) terminate HTTPS and forward over http with an
  // x-forwarded-proto header; trusting the proxy lets secure cookies work.
  app.set('trust proxy', 1);
  const server = http.createServer(app);

  app.use(
    cors({
      origin: CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  const sessionMiddleware = session({
    name: 'mika.sid',
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production', // true behind HTTPS in prod
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7d hard cap; inactivity expiry handled in middleware
    },
  });
  app.use(sessionMiddleware);

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  // Auth routes are open (the unlock endpoint must be reachable while locked).
  app.use('/api/auth', authRoutes);

  // Everything else requires an unlocked browser session.
  app.use('/api/accounts', requireUnlock, accountRoutes);
  app.use('/api/chats', requireUnlock, chatRoutes);
  app.use('/api/settings', requireUnlock, settingsRoutes);

  // Serve the built web UI from the same origin (production). The API routes
  // above are matched first; anything else falls back to the app shell so the
  // single-page app handles its own routing. In dev, Vite serves the UI instead.
  const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
  app.use(express.static(webDist));
  app.get(/^\/(?!api\/|socket\.io\/).*/, (req, res) => {
    res.sendFile(path.join(webDist, 'index.html'));
  });

  // --- socket.io: push live incoming messages to the operator's browser ---
  const io = new Server(server, {
    cors: { origin: CORS_ORIGIN, credentials: true },
  });

  // Share the express session with socket.io so sockets are gated too.
  io.engine.use(sessionMiddleware);

  io.use((socket, next) => {
    const req = socket.request;
    if (req.session && req.session.unlocked) return next();
    next(new Error('locked'));
  });

  io.on('connection', (socket) => {
    const unsubscribers = [];

    // Client asks to watch one of its own accounts' incoming messages.
    socket.on('watch', async (phone) => {
      const owner = socket.request.session && socket.request.session.ownerId;
      if (!owner) return;
      try {
        const off = await tg.subscribe(owner, phone, (msg) => {
          socket.emit('message', msg);
        });
        unsubscribers.push(off);
      } catch (e) {
        socket.emit('watch_error', { phone, error: e.message });
      }
    });

    socket.on('disconnect', () => {
      unsubscribers.forEach((off) => {
        try {
          off();
        } catch (e) {}
      });
    });
  });

  server.listen(PORT, () => {
    console.log(`[Soft-T] API + socket listening on http://localhost:${PORT}`);
  });

  const stop = async () => {
    console.log('\n[Soft-T] shutting down...');
    await tg.shutdown();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error('[Soft-T] fatal:', err);
  process.exit(1);
});
