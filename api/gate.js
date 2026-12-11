// The site-wide pass (see middleware.js). POST with the Supabase sign-in token: if it's the owner's or Jaden's
// account, sets an HttpOnly cookie signed with a key only the server knows, good for 30 days. DELETE clears it.
const SUPABASE_URL = "https://ksfbvtkbcnqiqvsazesd.supabase.co";
const SUPABASE_KEY = "sb_publishable_bWHSSPtt2UrFc4g5YQDwlA_CQF9Qw-d"; // publishable key, not a secret
const ALLOWED = ["a1be1e0f-896a-49c9-b997-a06979110fae", "2d2196b8-a62d-4586-b96c-9768467297ea", "4e71d03f-ab57-4a7e-ab9d-3dd72fe7a6d6"]; // owner (GitHub), Jaden (Google), mermich@umich.edu (Google; no Identification); same list in middleware.js
const DAYS = 30;
const enc = new TextEncoder();

async function sign(msg) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode("a403-gate:" + process.env.DATABASE_URL));
  const k = await crypto.subtle.importKey("raw", d, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Buffer.from(await crypto.subtle.sign("HMAC", k, enc.encode(msg))).toString("hex");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const clear = "a403_pass=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
  if (req.method === "DELETE") { res.setHeader("Set-Cookie", clear); return res.status(204).end(); }
  if (req.method !== "POST") return res.status(405).json({ error: "POST or DELETE only." });
  if (!process.env.DATABASE_URL) return res.status(500).json({ error: "The gate isn't set up." });
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || "");
  let id = null;
  if (m) {
    const r = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { authorization: "Bearer " + m[1], apikey: SUPABASE_KEY } });
    if (r.ok) id = (await r.json())?.id || null;
  }
  if (!ALLOWED.includes(id)) { res.setHeader("Set-Cookie", clear); return res.status(403).json({ error: "This site is private for now." }); }
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400, msg = id + "." + exp;
  res.setHeader("Set-Cookie", `a403_pass=${msg}.${await sign(msg)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`);
  return res.status(200).json({ ok: true });
}
