// The whole site is private for now: only the owner's and Jaden's accounts get in.
// /api/gate sets a signed pass cookie after a sign-in on /login; this checks it on every page and file.
// To reopen the site to everyone, delete this file (and /api/gate's use on the login page can stay).
// Left open: the sign-in page and what it loads, the privacy page, and /api/* (each API checks the sign-in itself).
export const config = {
  matcher: ["/((?!login|privacy|api/|_vercel|assets/(?:sync\\.js|theme-toggle\\.js|theme\\.css|favicon\\.svg)).*)"],
};

const ALLOWED = ["a1be1e0f-896a-49c9-b997-a06979110fae", "2d2196b8-a62d-4586-b96c-9768467297ea", "4e71d03f-ab57-4a7e-ab9d-3dd72fe7a6d6"]; // owner (GitHub), Jaden (Google), mermich@umich.edu (Google; no Identification); same list in api/gate.js
const enc = new TextEncoder();
let keyP;
const key = () => keyP ??= crypto.subtle.digest("SHA-256", enc.encode("a403-gate:" + (process.env.DATABASE_URL || "")))
  .then(d => crypto.subtle.importKey("raw", d, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]));
const hex = s => new Uint8Array(s.match(/../g).map(h => parseInt(h, 16)));

async function passOk(cookie) {
  const m = /(?:^|;\s*)a403_pass=([0-9a-f-]{36})\.(\d+)\.([0-9a-f]{64})/.exec(cookie || "");
  if (!m || !ALLOWED.includes(m[1]) || +m[2] < Date.now() / 1000 || !process.env.DATABASE_URL) return false;
  return crypto.subtle.verify("HMAC", await key(), hex(m[3]), enc.encode(m[1] + "." + m[2]));
}

export default async function middleware(req) {
  if (await passOk(req.headers.get("cookie"))) return new Response(null, { headers: { "x-middleware-next": "1" } });
  const url = new URL(req.url);
  if ((req.headers.get("accept") || "").includes("text/html")) {
    const to = new URL("/login", url);
    to.searchParams.set("next", url.pathname + url.search);
    return Response.redirect(to, 302);
  }
  return new Response("This site is private for now.", { status: 401, headers: { "cache-control": "no-store" } });
}
