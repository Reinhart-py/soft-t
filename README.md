# Soft-T

Soft-T is a self hosted web app for managing your own Telegram accounts. Think Telegram Web, but one place for all your numbers. You log an account in once, it stays saved, and you can read, switch between accounts, and send messages.

Everyone unlocks with their own license and sees only their own accounts. Hand a friend a license and they get a private space. Nothing is forwarded anywhere, and no one else can see your accounts.

## What you need

Just [Node.js](https://nodejs.org) 18+. The database is already online and built in, so there is nothing to set up. Open it on any machine, enter your license, and your accounts are there.

## Run it

```bash
git clone https://github.com/Reinhart-py/soft-t.git
cd soft-t
npm run build
npm start
```

When it starts it prints the addresses to open:

```
[Soft-T] running. Open it at:
  this computer : http://localhost:4000
  same network  : http://192.168.1.23:4000
```

The second one is for friends on the same wifi. Leave the command running on whatever machine you want to be the server.

Developing instead? Run the two dev servers in separate terminals, `npm --prefix server run dev` and `npm --prefix web run dev`, then open `http://localhost:5173`.

## Licenses and access

There is no sign up. People get in with a license key, and you create, turn off, or set an expiry on licenses in the Jules admin panel. Each license owns its own accounts.

Access is checked on every unlock:

- Turn a license off and that person can no longer open the app, even if they already saved their Telegram API details. Turn it back on and they are back in, with all their accounts still there. Nothing is deleted, so no one loses an account.
- A license past its expiry date stops working the same way.

So it is a pause switch, not a delete. Good for blocking people during an update and letting them back in after.

### Owner override

You should never lock yourself out while turning other people off. Mark your own license as an owner license and it always works, ignoring the expiry and the off switch:

```bash
cd server
node src/scripts/set-owner.js "your-license-key"        # make it an owner license
node src/scripts/set-owner.js "your-license-key" off     # undo it
```

## Add your Telegram accounts

1. Open the app and unlock with your license.
2. Go to Settings and paste your Telegram App ID and App hash. You get them free at <https://my.telegram.org> under API development tools. They just name the app to Telegram, they are not your account password, and you enter them once.
3. Press Add account, then type the phone number, then the code Telegram sends, then your two step password if you have one.

Everyone can use their own App ID and hash, or you can set one for everyone with `TELEGRAM_API_ID` and `TELEGRAM_API_HASH` in `server/.env`.

## The database

By default the data lives in a built in online database, so it follows you to any machine and you never set it up again. To point it somewhere else, your own cloud cluster or a local MongoDB, put one line in `server/.env`:

```bash
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER_HOST/soft-t?retryWrites=true&w=majority
# or local:
MONGO_URI=mongodb://127.0.0.1:27017/soft-t
```

That always wins over the built in default.

## Install it as an app

Soft-T is a PWA, so you can install it. Open it in Chrome on a phone or a computer and use Add to Home Screen or Install. It gets its own icon and opens like a normal app.

## Settings

- Telegram API, your App ID and hash, saved per person.
- Lock after inactivity, off by default since Telegram already expires its own device logins. Set a number of minutes if you want the browser to ask for the license again after a while. Your accounts stay logged in either way.

## Host it online

`npm start` already serves the app, the API, and the live connection from one address, so any always on Node host works (Fly.io, Render, or a free Oracle Cloud VM). A static only host like Cloudflare Pages will not work. A `Dockerfile` is included:

```bash
docker build -t soft-t .
docker run -p 8080:8080 soft-t
```

## Note

This is for running your own Telegram accounts, nothing else. No bots, no forwarding, no watching anyone. Keep your license keys private, and if you use your own database give it a strong password.

Built by Reinhart.
