# Soft-T

A self-hosted web app for managing **your own** Telegram accounts — like Telegram Web, but one place for all your numbers, run on your own machine or server. Log in your accounts, read and switch between them, send messages, and your logins stay saved in the database so you never have to sign in again.

Each person unlocks the app with **their own key** and sees **only their own accounts**. Share a key with a friend and they get their own private space. Nothing is forwarded anywhere — accounts are read and used only by their owner.

---

## What it is (and isn't)

- **Is:** a personal, multi-account Telegram client you host yourself. Your sessions live in your database.
- **Isn't:** a bot, a forwarder, or anything that sends your data to a third party. There is no surveillance of any kind.

---

## How access works

There is no public sign-up. You issue **access keys**, one per person you invite:

```bash
# from the server folder
node src/scripts/add-key.js "a-long-secret-key" "Alex's key"
node src/scripts/list-keys.js   # see the keys you've issued
```

Each key owns its own set of accounts. Someone with Alex's key can only see and use the accounts Alex logged in.

---

## What you need

- **Node.js** 18 or newer
- **MongoDB** — local for testing, or a free MongoDB Atlas cluster for hosting
- **Telegram API credentials** — a free App ID and App hash from <https://my.telegram.org> → *API development tools*. These identify the app to Telegram (they are **not** your account password). Without them Telegram refuses the connection.

---

## Run it locally

```bash
git clone https://github.com/Reinhart-py/soft-t.git
cd soft-t
```

**1. Configure the server**

```bash
cd server
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | What it is |
|---|---|
| `MONGO_URI` | Your MongoDB connection string (local or Atlas). The database name is `mika`. |
| `SESSION_SECRET` | A long random string (signs the login cookie). |
| `TELEGRAM_API_ID` / `TELEGRAM_API_HASH` | From my.telegram.org. |
| `PORT` | API + socket port (default `4000`). |
| `DEFAULT_SESSION_TIMEOUT_MINUTES` | How long of no activity before the browser locks (default `30`; also changeable in Settings). |
| `CORS_ORIGIN` | The web app's URL (dev default `http://localhost:5173`). |

> `.env` is gitignored — never commit it.

**2. Install and start**

```bash
# server (from soft-t/server)
npm install
npm run dev          # starts the API + socket on :4000

# web (from soft-t/web, in a second terminal)
npm install
npm run dev          # starts the UI on :5173
```

**3. Open** <http://localhost:5173>, unlock with a key you issued, then add a Telegram account (phone number → code → 2FA password if you have one).

---

## Run it as one service (for hosting)

For a deployed server, the Node server also serves the built UI, the API, and the live socket from **one URL** — no separate web server needed.

```bash
# from the repo root
npm run build        # installs deps and builds the web UI
NODE_ENV=production npm start
```

The server then listens on `PORT` (set by your host) and serves everything. A **Dockerfile** is included for container hosts:

```bash
docker build -t soft-t .
docker run -p 8080:8080 --env-file server/.env soft-t
```

### Hosting notes

- It needs an **always-running Node host** (not a static-only host like Cloudflare Pages), because it keeps a live connection to Telegram and uses web sockets. Good free options: Fly.io, Render, or an Oracle Cloud always-free VM.
- Put secrets in the host's **environment variables** (`MONGO_URI`, `SESSION_SECRET`, `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `NODE_ENV=production`), not in a committed file.
- Set `CORS_ORIGIN` to your deployed URL.
- Use **MongoDB Atlas** (free tier) for the database. Use a strong password and restrict network access.
- `NODE_ENV=production` turns on secure cookies (the app already trusts the host's HTTPS proxy).

---

## Settings

- **Inactivity timeout** — how long before the browser session locks. The Telegram login itself stays saved in the database; only the browser session expires.

---

## Security

- Keep `.env` out of git (it already is).
- Use long, unguessable access keys.
- Lock down your MongoDB (strong password, IP allow-list).
- Your Telegram sessions live in your database — host it somewhere you trust.

---

Built by Reinhart.
