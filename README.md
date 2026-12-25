# StudyHub Telegram Stream — GitHub + Cloudflare starter

This repository contains:

- `pages/`: a simple Cloudflare Pages video test page.
- `worker/`: a Cloudflare Worker that securely proxies streaming requests and preserves HTTP `Range` headers for seeking.
- `backend/`: your original FastAPI + Telethon server for a Python-capable host.

## Important: Cloudflare-only limitation

Your original server uses Telethon's MTProto client and an authorized `TELEGRAM_SESSION`. Cloudflare Workers/Pages cannot simply execute this existing long-running Telethon server by adding `TELEGRAM_API_ID` and `TELEGRAM_API_HASH` secrets. The Worker in this repository is a proxy; it requires a reachable Python backend. The 500–800 MB file is streamed through the proxy without buffering the whole response, but the source backend must still run somewhere.

**Do not deploy the `backend/` folder as a Pages project.** Pages hosts the static test page only. The Worker secrets `TELEGRAM_API_ID` and `TELEGRAM_API_HASH` alone do not create a Telethon session or a running Telegram client. The backend also needs `TELEGRAM_SESSION`.

## 1. Upload to GitHub

1. Create a new empty GitHub repository.
2. Extract this ZIP on your phone/computer.
3. Upload the contents of this folder (the `README.md`, `worker`, `pages`, and `backend` folders) to the repository root.
4. Never upload real `.env` files, Telegram session strings, API hashes, or stream keys.

## 2. Deploy the Worker

1. Open Cloudflare Dashboard → Workers & Pages → Create → Worker.
2. Connect the GitHub repository, or deploy the `worker/` folder using Wrangler.
3. Set these under Worker → Settings → Variables and Secrets → Secrets:
   - `BACKEND_URL` = base URL of your running Python backend, without a trailing slash.
   - `STREAM_KEY` = the same strong secret configured as `STREAM_KEY` on the Python backend.
4. Deploy/redeploy.
5. Test `https://YOUR-WORKER.workers.dev/health`.

If `/health` returns an error, the backend is not reachable or its environment is not configured.

## 3. Deploy the Pages test page

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Select this repository.
3. Framework preset: `None`.
4. Build command: leave empty.
5. Build output directory: `pages`.
6. Deploy. The site will provide a basic player test page.

## 4. Backend environment (on the Python host)

The Python backend needs these environment variables:

- `TELEGRAM_API_ID`
- `TELEGRAM_API_HASH`
- `TELEGRAM_SESSION` (Telethon StringSession; API ID/hash alone are not enough)
- `STREAM_KEY` (must match the Worker secret)

Use `backend/.env.example` as a name reference only. Do not commit actual values.

## 5. Playback URL

`https://YOUR-WORKER.workers.dev/video/MESSAGE_ID?chat=-100CHANNEL_ID`

The Worker forwards browser `Range` requests and the upstream response stream, so seeking can work if the backend supports it.

## Free hosting reality

Cloudflare Pages and the Worker proxy can be used on their Free plans within their limits. A continuously available Python/Telethon origin is a separate requirement; this repository does not pretend Cloudflare Pages or a basic Worker can replace that origin. If you require **everything** to run only on Cloudflare Free with no other machine/service, this Telethon-based 500–800 MB streaming setup is not deployable as-is.
