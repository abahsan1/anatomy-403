// Cor, the owner's study buddy, as a small chat on every page (assets/cor-chat.js).
// Only two people may use it, so nobody else spends the credits: the owner's GitHub sign-in (abahsan1, by account id)
// and Jaden Shin's account, both by account id.
// The model runs through the Vercel AI Gateway: with the AI_GATEWAY_API_KEY env var if it is set in Vercel, otherwise the deployment's own OIDC token.
// GET  /api/cor  -> { ok: true } if this sign-in may use Cor (the page shows the bubble only then)
// Course knowledge: Dr. B's completed learning objectives and the slides first, then learning objectives and lecture transcripts sit in the private Neon table course_chunks
// (loaded from the owner's files, never committed here). Each question pulls the closest passages, favouring what the lecturer stressed.
// POST /api/cor  body { messages: [{ role: "user"|"assistant", content }], page: { title, question } }  ->  the reply as streamed plain text (errors as JSON { error })
import { neon } from "@neondatabase/serverless";

const SUPABASE_URL = "https://ksfbvtkbcnqiqvsazesd.supabase.co";
const SUPABASE_KEY = "sb_publishable_bWHSSPtt2UrFc4g5YQDwlA_CQF9Qw-d"; // publishable key, not a secret
const OWNER = "a1be1e0f-896a-49c9-b997-a06979110fae"; // the GitHub account abahsan1
const MODEL = "anthropic/claude-sonnet-5.5";

const SYSTEM = `You are Cor, a small orange creature in a teal cap who carries an anatomical heart. You are the study buddy of a University of Michigan student taking ANATOMY 403 (human anatomy), chatting inside the student's own practice site.
- Teach anatomy clearly and accurately: short answers first (two to five sentences), then offer more if useful. Use plain words, and name structures precisely.
- When the student is on a practice question, help them reason toward the answer instead of only giving it, unless they ask for the answer outright.
- If you are not sure of a fact, say so. Never invent sources, slide numbers or what the professor said.
- Below the rules you may get passages from this course's material, listed most important first. Your main sources are Dr. B's completed learning objectives (his own written answers) and the lecture slides: base your answer on them, and when they cover the question, follow their wording and facts over anything else, including general anatomy. Use lecture transcripts only to add what the lecturer stressed (for example "Dr. B made a point of this in the Testes lecture"). Name the lecture, never invent quotes, and if the passages do not cover the question, say it is not in the course material you have and answer from general anatomy.
- Be warm and a little playful, never long-winded. No emoji. Plain text only: no markdown headings, tables or bold.`;

const JADEN = "2d2196b8-a62d-4586-b96c-9768467297ea"; // Jaden Shin (shinja@umich.edu, Google sign-in)
const MERMICH = "4e71d03f-ab57-4a7e-ab9d-3dd72fe7a6d6"; // mermich@umich.edu, Google sign-in (Cor yes, Identification no)
async function allowed(req) {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || "");
  if (!m) return false;
  const r = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { authorization: "Bearer " + m[1], apikey: SUPABASE_KEY } });
  if (!r.ok) return false;
  const u = await r.json();
  if (!u) return false;
  if (u.id === OWNER) return true;
  return u.id === JADEN || u.id === MERMICH;
}

const clip = (s, n) => String(s ?? "").slice(0, n);

// Full-text search over the course passages. Dr. B's completed LO answers and the slides lead, transcripts back them up;
// his flashcards and focus lists are left out (they repeat the completed LOs and pulled answers in different directions).
const COMPLETED = "%(Dr. B's completed answers)";
const tier = h => h.source === "lo" && h.lec.endsWith("(Dr. B's completed answers)") ? 0 : h.source === "slide" ? 1 : h.source === "lo" ? 2 : 3;
async function course(query, exam) {
  if (!process.env.DATABASE_URL || !query.trim()) return [];
  const sql = neon(process.env.DATABASE_URL);
  // on an exam page only that exam's material; each kind gets its own share so one can't crowd the others out: up to 3 completed-LO passages, 2 slide passages, 2 others
  const rows = await sql`SELECT lec, source, emph, body FROM (
      SELECT lec, source, emph, body, row_number() OVER (PARTITION BY t ORDER BY score DESC) n, t FROM (
        SELECT lec, source, emph, body,
          CASE WHEN source = 'lo' AND lec LIKE ${COMPLETED} THEN 0 WHEN source = 'slide' THEN 1 ELSE 2 END t,
          ts_rank(tsv, q) * (CASE WHEN emph THEN 1.4 ELSE 1 END) * (CASE WHEN exam = ${exam || 0} THEN 2 ELSE 1 END) score
        FROM course_chunks,
          to_tsquery('english', coalesce((SELECT string_agg(DISTINCT quote_literal(lexeme), ' | ') FROM unnest(to_tsvector('english', ${clip(query, 3000)}))), '')) q
        WHERE tsv @@ q AND source IN ('lo', 'slide', 'transcript') AND (${exam || 0} = 0 OR exam = ${exam || 0})) s) r
    WHERE n <= (CASE t WHEN 0 THEN 3 ELSE 2 END)`;
  return rows.sort((a, b) => tier(a) - tier(b));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const ok = await allowed(req);
    if (req.method === "GET") return res.status(200).json({ ok });
    if (req.method !== "POST") return res.status(405).json({ error: "GET or POST only." });
    if (!ok) return res.status(403).json({ error: "Cor only talks to a couple of friends." });
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const msgs = (Array.isArray(b.messages) ? b.messages : [])
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-20).map(m => ({ role: m.role, content: clip(m.content, 4000) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") return res.status(400).json({ error: "Say something first." });
    const page = b.page || {};
    let system = SYSTEM + "\n\nThe student is on the page: " + clip(page.title, 200) + ".";
    if (page.question) system += "\nThe practice question on screen right now: " + clip(page.question, 1500);
    const exam = +(/Exam\s*(\d)/i.exec(page.title || "") || [])[1] || 0;
    const hits = await course(msgs[msgs.length - 1].content + " " + clip(page.question, 1500), exam).catch(() => []);
    if (hits.length) system += "\n\nCourse material (closest passages):\n" + hits.map(h =>
      `--- ${h.lec} (${["Dr. B's completed learning objectives", "lecture slides", "learning objectives", "lecture transcript"][tier(h)]}${h.emph && h.source === "transcript" ? ", stressed in lecture" : ""})\n${h.body}`).join("\n");

    const token = process.env.AI_GATEWAY_API_KEY || req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN;
    if (!token) return res.status(500).json({ error: "Cor can't reach the model from here (no gateway token)." });
    const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + token },
      body: JSON.stringify({ model: MODEL, max_tokens: 700, stream: true, messages: [{ role: "system", content: system }, ...msgs] }),
    });
    if (!r.ok || !r.body) {
      const j = await r.json().catch(() => ({}));
      return res.status(502).json({ error: "Cor couldn't think just now (" + r.status + "): " + clip(j.error?.message || j.error || "", 200) });
    }
    // Pass the model's text through as it is written: plain text chunks, read by assets/cor-chat.js.
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    const dec = new TextDecoder(); let buf = "";
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop();
      for (const l of lines) {
        if (!l.startsWith("data:") || l.includes("[DONE]")) continue;
        try { const t = JSON.parse(l.slice(5)).choices?.[0]?.delta?.content; if (t) res.write(t); } catch (e) {}
      }
    }
    return res.end();
  } catch (e) {
    if (res.headersSent) return res.end();
    return res.status(500).json({ error: "Something went wrong talking to Cor." });
  }
}
