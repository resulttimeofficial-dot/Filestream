# Worker deployment

Deploy this folder as a Cloudflare Worker. Add encrypted secrets `BACKEND_URL` and `STREAM_KEY` in Worker settings. This Worker forwards streaming and Range requests to the Telethon backend; it does not itself log in to Telegram.

For CLI deployment: `npm install -g wrangler`, `wrangler login`, `wrangler secret put BACKEND_URL`, `wrangler secret put STREAM_KEY`, `wrangler deploy`.
