/**
 * Cloudflare Worker reverse proxy for the StudyHub Telethon origin.
 * It does NOT run Telethon or connect to Telegram MTProto itself.
 * Configure BACKEND_URL and STREAM_KEY as Worker secrets.
 */
export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD, OPTIONS" } });
    }

    if (incoming.pathname === "/health") {
      if (!env.BACKEND_URL) return json({ ok: false, error: "BACKEND_URL secret is not configured" }, 503);
      const upstream = new URL("/health", env.BACKEND_URL);
      const response = await fetch(upstream, { method: "GET", headers: authHeaders(env) });
      return new Response(response.body, { status: response.status, headers: cors(response.headers) });
    }

    if (!/^\/video\/\d+$/.test(incoming.pathname)) {
      return json({ error: "Use /video/{telegram_message_id}?chat={channel_id}" }, 404);
    }
    if (!env.BACKEND_URL) return json({ error: "BACKEND_URL secret is not configured. A Telethon backend is required." }, 503);

    const target = new URL(incoming.pathname + incoming.search, env.BACKEND_URL);
    const headers = new Headers();
    for (const name of ["range", "if-range", "if-none-match", "if-modified-since"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (env.STREAM_KEY) headers.set("x-stream-key", env.STREAM_KEY);

    const upstream = await fetch(target, {
      method: request.method,
      headers,
      redirect: "manual"
    });
    const responseHeaders = cors(upstream.headers);
    responseHeaders.set("Cache-Control", "private, no-store");
    responseHeaders.set("X-Content-Type-Options", "nosniff");
    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders
    });
  }
};

function authHeaders(env) {
  const h = new Headers();
  if (env.STREAM_KEY) h.set("x-stream-key", env.STREAM_KEY);
  return h;
}
function cors(source = new Headers()) {
  const h = new Headers(source);
  h.set("Access-Control-Allow-Origin", "*");
  h.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  h.set("Access-Control-Allow-Headers", "Range, If-Range, Content-Type");
  h.set("Access-Control-Expose-Headers", "Accept-Ranges, Content-Length, Content-Range, Content-Type");
  return h;
}
function json(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" } });
}
