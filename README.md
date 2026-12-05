# Soft-T

A self-hosted web app for managing **your own** Telegram accounts — like Telegram Web, but one place for all your numbers. Log your accounts in once; they stay saved so you never sign in again. Switch between them, read, and send messages.

Each person unlocks with **their own key** and sees **only their own accounts**. Hand a friend a key and they get a private space. Nothing is forwarded anywhere.

---

## Run it

You just need **Node.js 18+**. The database is already online (built in), so there's nothing to set up — unlock with your key on any machine and the same data is there.

```bash
git clone https://github.com/Reinhart-py/soft-t.git
cd soft-t
npm run build        # one time: installs everything and builds the UI
npm start
```

That's it — no config files to edit. On start it prints the addresses:

```
[Soft-T] running. Open it at:
  this computer : http://localhost:4000
  same network  : http://192.168.1.23:4000   <-- share this with friends on your Wi-Fi
```

Anyone on the same Wi-Fi can open that second address. Leave the command running on whatever machine you want to be the server.

> Developing? Run `npm --prefix server run dev` and `npm --prefix web run dev` in two terminals instead — the UI opens on `http://localhost:5173` with live reload.

---

## Licenses & access

There is no public sign-up. People unlock with a **license key**, issued and managed in the **Jules admin panel** (create, disable, set an expiry date). Each license owns its own accounts — someone only ever sees what they logged in.

Access is enforced on every unlock:

- A **disabled** license (turned off in the panel) stops working immediately — even if that person already saved their Telegram API credentials.
- An **expired** license stops working on its expiry date.

### Owner override

You, the owner, should never lock yourself out while revoking others. Mark your own license as an **owner license** — it always unlocks, ignoring expiry and the disabled flag:

```bash
cd server
node src/scripts/set-owner.js "your-license-key"        # make it an owner license
node src/scripts/set-owner.js "your-license-key" off    # undo
```

---

## Add your Telegram accounts

1. Open the app and unlock with your key.
2. Go to **Settings** and paste your **Telegram App ID** and **App hash** — get them free at <https://my.telegram.org> → *API development tools*. (These just identify the app to Telegram; they are **not** your account password. You enter them once.)
3. **Add account** → phone number → the code Telegram sends → your 2FA password if you use one.

Everyone can use their own App ID/hash, or you can set one for everyone with `TELEGRAM_API_ID` / `TELEGRAM_API_HASH` in `server/.env`.

---

## Use a different database (optional)

By default the data lives in the built-in online database, so it follows you to any machine. To point Soft-T somewhere else instead — your own cloud cluster, or a local MongoDB — set one line in `server/.env`:

```bash
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER_HOST/mika?retryWrites=true&w=majority
# or local: MONGO_URI=mongodb://127.0.0.1:27017/mika
```

That always wins over the built-in default. A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works.

---

## Host it online (optional)

`npm start` already serves the UI, the API, and the live connection from one address, so any always-running Node host works (Fly.io, Render, or a free Oracle Cloud VM — a static-only host like Cloudflare Pages can't run it). Set `MONGO_URI` (Atlas) and `NODE_ENV=production` in the host's environment variables; a `Dockerfile` is included if you prefer containers:

```bash
docker build -t soft-t .
docker run -p 8080:8080 soft-t
```

---

## Settings & security

- **Telegram API** — your App ID/hash, saved per person.
- **Lock after inactivity** — off by default (Telegram manages its own device logins). Set a number of minutes if you want the browser to re-ask for the key; your accounts stay logged in regardless.
- Keep your access keys long and private. If you use a cloud database, give it a strong password and restrict network access.

---

Built by Reinhart.
