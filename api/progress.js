// Saves and loads the signed-in person's study progress.
// The browser sends its Supabase sign-in token; this checks it with Supabase Auth and keys the
// progress by the account's id, so nobody can read or write someone else's progress.
// GET  /api/progress  -> { data: { storageKey: value }, at }
// PUT  /api/progress  body { data: { storageKey: value }, at }  merges the keys in.
// GET  /api/progress?counts=1  -> { total, correct, est, byExam: { "exam-4": { n, r, e } }, since }  answers attempted
//   (est and e: an estimate of answers from before counting began, kept apart so the share right uses tracked answers only)
// POST /api/progress  body { add: [{ exam: "exam-4", n, r }] }  adds first-try answers (n tried, r right)
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const SUPABASE_URL = "https://ksfbvtkbcnqiqvsazesd.supabase.co";
const SUPABASE_KEY = "sb_publishable_bWHSSPtt2UrFc4g5YQDwlA_CQF9Qw-d"; // publishable key, not a secret
const KEY = /^(flags:|neuro2-|cardio-|msk-|gi-)[\w :&.,'-]{1,80}$/;
const MAX_BYTES = 2_000_000;

let ready;
const init = () => (ready ??= sql`
  CREATE TABLE IF NOT EXISTS progress (
    code text PRIMARY KEY,
    data jsonb NOT NULL DEFAULT '{}'::jsonb,
    at bigint NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`.then(() => sql`
  CREATE TABLE IF NOT EXISTS answer_counts (
    code text PRIMARY KEY,
    total bigint NOT NULL DEFAULT 0,
    correct bigint NOT NULL DEFAULT 0,
    by_exam jsonb NOT NULL DEFAULT '{}'::jsonb,
    since timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`).then(() => sql`ALTER TABLE answer_counts ADD COLUMN IF NOT EXISTS est bigint NOT NULL DEFAULT 0`));
const EXAM = /^exam-[1-9]$/;

// who is asking: the account id from a valid Supabase token, or null
async function account(req) {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || "");
  if (!m) return null;
  const r = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { authorization: "Bearer " + m[1], apikey: SUPABASE_KEY } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && typeof u.id === "string" ? u.id : null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const id = await account(req);
    if (!id) return res.status(401).json({ error: "Sign in to save progress." });
    const code = "user:" + id;
    await init();
    if (req.method === "GET" && req.query.counts) {
      const rows = await sql`SELECT total, correct, est, by_exam, since FROM answer_counts WHERE code = ${code}`;
      const r = rows[0];
      return res.status(200).json(r ? { total: Number(r.total), correct: Number(r.correct), est: Number(r.est), byExam: r.by_exam, since: r.since } : { total: 0, correct: 0, est: 0, byExam: {}, since: null });
    }
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const add = body.add;
      if (!Array.isArray(add) || !add.length || add.length > 9) return res.status(400).json({ error: "Expected { add: [...] }." });
      for (const a of add) {
        const n = Number(a && a.n), r = Number(a && a.r);
        if (!EXAM.test(String(a && a.exam)) || !Number.isInteger(n) || !Number.isInteger(r) || n < 1 || n > 2000 || r < 0 || r > n) {
          return res.status(400).json({ error: "Unexpected count." });
        }
      }
      // one atomic add per exam, so two devices answering at once never lose a count
      for (const { exam, n, r } of add) {
        await sql`
          INSERT INTO answer_counts (code, total, correct, by_exam)
          VALUES (${code}, ${n}, ${r}, jsonb_build_object(${exam}::text, jsonb_build_object('n', ${n}::bigint, 'r', ${r}::bigint)))
          ON CONFLICT (code) DO UPDATE SET
            total = answer_counts.total + EXCLUDED.total,
            correct = answer_counts.correct + EXCLUDED.correct,
            by_exam = answer_counts.by_exam || jsonb_build_object(${exam}::text, COALESCE(answer_counts.by_exam -> ${exam}::text, '{}'::jsonb) || jsonb_build_object(
              'n', COALESCE((answer_counts.by_exam -> ${exam}::text ->> 'n')::bigint, 0) + ${n}::bigint,
              'r', COALESCE((answer_counts.by_exam -> ${exam}::text ->> 'r')::bigint, 0) + ${r}::bigint)),
            updated_at = now()`;
      }
      return res.status(200).json({ ok: true });
    }
    if (req.method === "GET") {
      const rows = await sql`SELECT data, at FROM progress WHERE code = ${code}`;
      return res.status(200).json(rows[0] ? { data: rows[0].data, at: Number(rows[0].at) } : { data: {}, at: 0 });
    }
    if (req.method === "PUT") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const data = body.data, at = Number(body.at);
      if (!data || typeof data !== "object" || Array.isArray(data) || !Number.isFinite(at)) {
        return res.status(400).json({ error: "Expected { data, at }." });
      }
      for (const [k, v] of Object.entries(data)) {
        if (!KEY.test(k) || typeof v !== "string") return res.status(400).json({ error: "Unexpected key: " + k.slice(0, 40) });
      }
      const json = JSON.stringify(data);
      if (json.length > MAX_BYTES) return res.status(413).json({ error: "Progress is too large to save." });
      const rows = await sql`
        INSERT INTO progress (code, data, at) VALUES (${code}, ${json}::jsonb, ${at})
        ON CONFLICT (code) DO UPDATE
          SET data = progress.data || EXCLUDED.data,
              at = GREATEST(progress.at, EXCLUDED.at),
              updated_at = now()
        RETURNING at`;
      return res.status(200).json({ ok: true, at: Number(rows[0].at) });
    }
    res.setHeader("Allow", "GET, PUT, POST");
    return res.status(405).json({ error: "Use GET, PUT or POST." });
  } catch (e) {
    console.error("progress api", e);
    return res.status(500).json({ error: "The progress store isn't reachable right now." });
  }
}
