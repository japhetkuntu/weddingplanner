// Serves ovutor.com's pages as finished HTML. nginx hands this process every request that isn't a
// static file (see backend/deploy/nginx.conf); marketing pages come back rendered with their live
// content from the client API, everything else (a couple's own site) gets the plain app shell.
// No dependencies beyond Node itself — the render bundle (dist/server) has React etc. built in.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 5002);
const HOST = process.env.HOST ?? "127.0.0.1";
// The client API as reached from this machine — straight to Kestrel, skipping the public hop.
const API_BASE = (process.env.API_INTERNAL_URL ?? "http://127.0.0.1:5000").replace(/\/$/, "");
// Public site address, used for canonical links when a request's own host can't be trusted.
const SITE_ORIGIN = process.env.SITE_ORIGIN ?? "";
const CLIENT_DIR = path.resolve(process.env.CLIENT_DIR ?? path.join(here, "../dist/client"));
const SERVER_ENTRY = path.resolve(process.env.SERVER_ENTRY ?? path.join(here, "../dist/server/entry-server.js"));

const template = fs.readFileSync(path.join(CLIENT_DIR, "index.html"), "utf8");
const { render } = await import(pathToFileURL(SERVER_ENTRY).href);

const MIME = {
  ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2", ".json": "application/json",
};

// The JSON handed to the browser sits inside a <script>; escape anything that could close it.
const safeJson = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

function page({ html, head, state }) {
  let out = template;
  if (head) out = out.replace(/<title>[^<]*<\/title>/, "").replace("<!--ssr-head-->", head);
  out = out.replace("<!--ssr-outlet-->", html);
  out = out.replace("<!--ssr-state-->", state ? `<script>window.__OVUTOR_STATE__=${safeJson(state)}</script>` : "");
  return out;
}

/** Static files, for running without nginx in front (local checks). In production nginx serves
 * these itself and never sends them here. */
function tryStatic(req, res, pathname) {
  if (!path.extname(pathname) || pathname === "/index.html") return false;
  const file = path.join(CLIENT_DIR, path.normalize(decodeURIComponent(pathname)));
  if (!file.startsWith(CLIENT_DIR + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
  res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  const url = req.url ?? "/";
  const pathname = url.split("?")[0];
  if (tryStatic(req, res, pathname)) return;

  const proto = String(req.headers["x-forwarded-proto"] ?? "http").split(",")[0].trim();
  const origin = SITE_ORIGIN || `${proto}://${req.headers.host ?? "localhost"}`;
  let result;
  try {
    result = await render(url, API_BASE, origin);
  } catch (err) {
    console.error(`[ssr] render failed for ${url}:`, err);
    result = { status: 200, html: "", head: "", state: null };
  }
  const body = page(result);
  res.writeHead(result.status, {
    "Content-Type": "text/html; charset=utf-8",
    // Content is edited live in the Admin Portal: always revalidate, never serve an old copy.
    "Cache-Control": "no-cache",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(req.method === "HEAD" ? undefined : body);
});

server.listen(PORT, HOST, () => console.log(`[ssr] listening on http://${HOST}:${PORT} (API ${API_BASE})`));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => process.exit(0)));
