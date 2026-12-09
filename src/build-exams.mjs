// Builds the Exam 1 (MSK), Exam 3 (Cardio) and Exam 4 (GI & Repro) pages on the Exam 2 (Neuro) page's design and engine.
// exam-2/neuro.html is the template: its stylesheet, sidebar and quiz engine are reused as they are;
// only the question data, the titles, the lecture list and the storage prefix change.
// Sources: src/exam-1-msk/msk1-5.html (the lecture quizzes' question lists) and src/exam-3-cardio/cardio-data.js.
import {readFileSync, writeFileSync} from "node:fs";

const root = new URL("../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");
const swap = (s, from, to) => {
  if (!s.includes(from)) throw new Error("Exam 2 page changed, missing: " + from.slice(0, 70));
  return s.split(from).join(to);
};
const js = v => JSON.stringify(v).replace(/<\/(script)/gi, "<\\/$1");

// ---------- split the Exam 2 page into its shell and its engine ----------
const neuro = read("exam-2/neuro.html");
const dataStart = neuro.indexOf("<script>\n// Each question");
const engineStart = neuro.indexOf("\n(function(){\nconst LECT=");
if (dataStart < 0 || engineStart < 0) throw new Error("Exam 2 page changed: can't find its data or engine");
const SHELL = neuro.slice(0, dataStart);
const ENGINE = neuro.slice(engineStart, neuro.lastIndexOf("</script>"));

function engineFor(ex) {
  let e = ENGINE;
  e = e.replace(/const LECT=\{[^}]*\};/, () => "const LECT=" + js(Object.fromEntries(ex.lectures.map(l => [l.n, l.short]))) + ";");
  e = swap(e, "#lecture-([1-6])$", `#lecture-([1-${ex.lectures.length}])$`);
  e = swap(e, "'neuro2-", "'" + ex.prefix);
  // the Neuro-only key migration
  e = e.replace(/\(function migrateBlanks\(\)\{[\s\S]*?localStorage\.setItem\('[a-z0-9-]+sessions',r\)\}\}catch\(e\)\{\}\}\)\(\);\n/, "");
  if (e.includes("migrateBlanks")) throw new Error("Exam 2 page changed: migrateBlanks");
  // a saved set keeps each question's shuffled option texts; if a question's options were reworded since,
  // the old texts no longer match the answer key and a right pick is marked wrong, so reshuffle the current ones
  e = swap(e, "return q?{...q,multi:Array.isArray(q.c),opts:o}:null}).filter(Boolean);",
    "if(!q)return null;const cur=[...(Array.isArray(q.c)?q.c:[q.c]),...q.w];const same=Array.isArray(o)&&o.length===cur.length&&cur.every(x=>o.includes(x));return {...q,multi:Array.isArray(q.c),opts:same?o:shuffle(cur),stale:!same}}).filter(Boolean);");
  e = swap(e, "cross:s.cross||{}};renderMCQ(true);return}",
    "cross:s.cross||{}};list.forEach((q,j)=>{if(q.stale){delete mq.ans[j];delete mq.cross[j]}});renderMCQ(true);return}");
  // slide notes and fill-in explanations
  e = swap(e, "const saidNote=x=>x.said?'<p class=\"said\"><b>In lecture:</b> '+esc(x.said)+'</p>':'';",
    "const saidNote=x=>(x.said?'<p class=\"said\"><b>In lecture:</b> '+esc(x.said)+'</p>':'')+(x.note?'<p class=\"said\"><b>Your slide note:</b> '+esc(x.note)+'</p>':'');");
  e = swap(e, '<div id="fbsaid" hidden>${saidNote(b)}</div>',
    '<div id="fbsaid" hidden>${b.e?\'<div class="explain">\'+esc(b.e)+\'</div>\':\'\'}${saidNote(b)}</div>');
  // questions tied to the owner's handwritten slide notes count as stressed too
  e = swap(e, "s==='said'?!!q.said:", "s==='said'?!!(q.said||q.note):");
  e = swap(e, "const saidBadge=x=>x.said?'<span class=\"said-badge\">Stressed in lecture</span>':'';",
    "const saidBadge=x=>x.said?'<span class=\"said-badge\">Stressed in lecture</span>':x.note?'<span class=\"said-badge\">On your slide notes</span>':'';");
  e = swap(e, ">Stressed in lecture (${n('said')})<", ">${QUESTIONS.some(q=>q.note)?'Stressed or in your notes':'Stressed in lecture'} (${n('said')})<");
  // question-style chips only when the bank has more than one style
  e = swap(e, "const n=s=>base.filter(q=>styleOk(q,s)).length;\n",
    "const n=s=>base.filter(q=>styleOk(q,s)).length;\n  if(!QUESTIONS.some(q=>q.deep||q.said))return '';\n");
  // no identification figures on these exams
  e = swap(e, "function sync(){\n", "function sync(){\n  if(!FIGS.length&&st.mode==='id')st.mode='mcq';\n");
  e = swap(e, "Clean sweep. Try another lecture or the identification set.", "Clean sweep. Try another lecture or fill in the blank.");
  e = swap(e, "Every multiple-choice question you miss, and every figure label you miss on its first check, lands here automatically.",
    "Every question you miss, and every fill-in sentence you miss on its first check, lands here automatically.");
  e = swap(e, "Tap Flag on a question or figure and it shows up here.", "Tap Flag on a question or sentence and it shows up here.");
  // muscle flashcards (MSK): their own deck, and part of "Everything"
  e = swap(e, "  FIGS.forEach(f=>{if(!inLec(f.lec))return;",
    "  MUSCLES.forEach(m=>{if(!inLec(m.l))return;if(src==='all'||src==='muscles')cards.push({type:'m',m,key:m.key})});\n  FIGS.forEach(f=>{if(!inLec(f.lec))return;");
  e = swap(e, "function cardFromKey(k){\n", "function cardFromKey(k){\n  if(k.startsWith('m:')){const m=MUSCLES.find(x=>x.key===k);return m?{type:'m',m,key:k}:null}\n");
  e = swap(e, "  if(c.type==='b'){const ws=", "  if(c.type==='m')return 'Give each: '+c.m.f.filter(x=>x[0]!=='Slides').map(x=>x[0]).join(' · ');\n  if(c.type==='b'){const ws=");
  e = swap(e, '<button class="chip" data-src="all"',
    '${MUSCLES.length?`<button class="chip" data-src="muscles" aria-pressed="${fc.src===\'muscles\'}">${CARD_LABEL} (${n(\'muscles\')})</button>`:\'\'}\n   <button class="chip" data-src="all"');
  e = swap(e, "  if(c.type==='b'){tag=",
    "  if(c.type==='m'){tag=LECT[c.m.l]+' · '+esc(c.m.g)+' · '+CARD_KIND;front=`<div class=\"front\">${esc(c.m.n)}</div>`;\n" +
    "    back=c.m.f.map(([k,v])=>`<div class=\"why\"><b>${esc(k)}:</b> ${esc(v)}</div>`).join('');}\n  else if(c.type==='b'){tag=");
  // Matching: select-all / matched-pair questions get their own tab; Multiple choice keeps the single-answer A–E ones
  if (ex.matching) {
    e = swap(e, "const st={mode:'mcq',lec:0,style:'all'};",
      "const st={mode:'mcq',lec:0,style:'all'};\nconst KIND=q=>(st.mode==='mt')===Array.isArray(q.c);");
    e = swap(e, "putSess('mcq',", "putSess(st.mode==='mt'?'mt':'mcq',");
    e = swap(e, "const s=getSess('mcq');", "const s=getSess(st.mode==='mt'?'mt':'mcq');");
    e = swap(e, "stale:!same}}).filter(Boolean);", "stale:!same}}).filter(q=>q&&KIND(q));");
    e = swap(e, "if(list.length){mq=", "if(list.length&&list.length===s.list.length){mq=");
    e = swap(e, "&&styleOk(q,st.style));", "&&styleOk(q,st.style)&&KIND(q));");
    e = swap(e, "const base=QUESTIONS.filter(q=>(!st.lec||q.l===st.lec)&&(!st.flagOnly||flags.has(qKey(q))));",
      "const base=QUESTIONS.filter(q=>(!st.lec||q.l===st.lec)&&(!st.flagOnly||flags.has(qKey(q)))&&KIND(q));");
    e = swap(e, "st.mode==='mcq'?QUESTIONS.filter(q=>inLec(q.l)&&flags.has(qKey(q)))",
      "(st.mode==='mcq'||st.mode==='mt')?QUESTIONS.filter(q=>inLec(q.l)&&flags.has(qKey(q))&&KIND(q))");
    e = swap(e, "if(st.mode==='mcq'){ if(vis('#next'))", "if(st.mode==='mcq'||st.mode==='mt'){ if(vis('#next'))");
    e = swap(e, "$('#m-mcq').setAttribute('aria-pressed',st.mode==='mcq');",
      "$('#m-mcq').setAttribute('aria-pressed',st.mode==='mcq');$('#m-mt').setAttribute('aria-pressed',st.mode==='mt');");
    e = swap(e, "st.mode==='mcq'?startMCQ():", "(st.mode==='mcq'||st.mode==='mt')?startMCQ():");
    e = swap(e, "$('#m-mcq').onclick=()=>{st.mode='mcq';sync()};",
      "$('#m-mcq').onclick=()=>{st.mode='mcq';sync()};\n$('#m-mt').onclick=()=>{st.mode='mt';sync()};");
  }
  // an exam with nothing in it yet: say so instead of showing an empty "0 of 0" set
  if (!ex.questions.length && !ex.blanks.length && !ex.muscles.length)
    e = swap(e, "document.body.dataset.mode=st.mode; updateFchip(); save(); ",
      "document.body.dataset.mode=st.mode; updateFchip(); save();\n  view.innerHTML='<div class=\"card\" style=\"padding:32px 28px\"><h2 style=\"margin:0 0 8px;font-size:1.5rem\">No questions yet</h2><p style=\"margin:0;color:var(--x-stage-muted);line-height:1.5\">This exam\\'s lectures are added here as they\\'re covered. Multiple choice, fill in the blank and flashcards will all show up on this page.</p><p style=\"margin:18px 0 0\"><a class=\"btn primary\" href=\"/\" style=\"display:inline-flex;text-decoration:none\">Back to all exams</a></p></div>';return;\n  ");
  return e;
}

function shellFor(ex) {
  let s = SHELL;
  s = swap(s, "<title>Neuro Exam 2 Practice</title>", `<title>${ex.title}</title>`);
  s = swap(s, "<h1>Neuro Exam 2 Practice</h1>", `<h1>${ex.title}</h1>`);
  s = s.replace(/<p>Anatomy 403 · Thursday[^<]*<\/p>/, () => `<p>${ex.sub}</p>`);
  s = s.replace(/(<div class="chips"[^>]*>\n)[\s\S]*?(\s*<button class="chip fchip")/, (_, a, b) => a +
    '      <button class="chip" data-l="0" aria-pressed="true">All lectures</button>\n' +
    ex.lectures.map(l => l.ready
      ? `      <button class="chip" data-l="${l.n}" aria-pressed="false">${l.chip}</button>`
      : `      <button class="chip" data-l="${l.n}" aria-pressed="false" disabled title="Coming soon">${l.chip}</button>`).join("\n") + b);
  s = swap(s, '<button id="m-id" aria-pressed="false">', '<button id="m-id" aria-pressed="false" hidden>');
  if (ex.matching) s = swap(s, '<button id="m-mcq" aria-pressed="true">Multiple choice</button>',
    '<button id="m-mcq" aria-pressed="true">Multiple choice</button>\n      <button id="m-mt" aria-pressed="false">Matching</button>')
    .replace("</head>", "<style>@media (min-width:561px) and (max-width:899px){.seg{grid-template-columns:repeat(4,1fr)}}</style>\n</head>");
  s = swap(s, '<link rel="stylesheet" href="/assets/neuro.css">',
    '<link rel="stylesheet" href="/assets/neuro.css">\n<style>@media (min-width:561px) and (max-width:899px){.seg{grid-template-columns:repeat(3,1fr)}}.chip:disabled{opacity:.5;cursor:default}</style>');
  return s;
}

function page(ex) {
  const data = "<script>\n" + ex.comment + "\n" +
    "const QUESTIONS=" + js(ex.questions) + ";\n" +
    "const BLANKS=" + js(ex.blanks) + ";\n" +
    "const MUSCLES=" + js(ex.muscles) + ";\n" +
    "const CARD_LABEL=" + js(ex.cardLabel || "Muscles") + ", CARD_KIND=" + js(ex.cardKind || "muscle") + ";\n" +
    "const FIGS=[], IMG={}, KEYMIG={};\n" +
    (ex.migrate || "") +
    engineFor(ex) + "</script>\n";
  return shellFor(ex) + data;
}

// ---------- Exam 1: MSK ----------
const MSK_LECS = ["Skeletal system basics", "Joints and skeletal muscle", "Head, neck and back", "Thorax, abdomen and upper limb", "Pelvis and lower limb"];
const msk = {questions: [], blanks: [], muscles: [], oldKeys: []};
const oldKey = q => {const t = (q.t || "") + "|" + (q.p || q.n || ""); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36)};
MSK_LECS.forEach((_, i) => {
  const l = i + 1;
  const Q = (0, eval)(read(`src/exam-1-msk/msk${l}.html`).match(/const Q = (\[[\s\S]*?\n\]);/)[1]);
  for (const q of Q) {
    if (q.t === "mc") {
      const item = {l, t: q.s, q: q.p, c: q.o[q.c], w: q.o.filter((_, k) => k !== q.c), e: q.e};
      msk.questions.push(item); msk.oldKeys.push([oldKey(q), "q:" + item.q]);
    } else if (q.t === "fill") {
      let k = 0;
      const blank = () => "[[" + q.a[k++].join("|") + "]]";
      let s = q.p.replace(/_{3,}/g, () => k < q.a.length ? blank() : "___");
      while (k < q.a.length) s += " " + blank();
      const item = {l, t: q.s, s, e: q.e};
      msk.blanks.push(item); msk.oldKeys.push([oldKey(q), "b:" + s]);
    } else if (q.t === "card") {
      msk.muscles.push({l, g: q.g, n: q.n, f: q.f, key: "m:" + l + "|" + q.n});
    } else throw new Error("unknown MSK item type " + q.t);
  }
});
// carry over flags from the old Exam 1 page (stored under its title, keyed by a hash of each item)
const mskMigrate = `(function(){try{if(localStorage.getItem('msk-flags'))return;const M=new Map(${js(msk.oldKeys)});
  const old=new Set();for(const t of ['MSK Exam 1 Practice','MSK1 Quiz: Skeletal System Basics']){try{JSON.parse(localStorage.getItem('flags:'+t)||'[]').forEach(k=>old.add(k))}catch(e){}}
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('flags:MSK')){try{JSON.parse(localStorage.getItem(k)||'[]').forEach(x=>old.add(x))}catch(e){}}}
  const out=[...old].map(k=>M.get(k)).filter(Boolean);if(out.length)localStorage.setItem('msk-flags',JSON.stringify(out))}catch(e){}})();\n`;

writeFileSync(new URL("exam-1/msk.html", root), page({
  title: "MSK Exam 1 Practice",
  sub: "Anatomy 403 · musculoskeletal lectures 1 to 5: multiple choice, fill in the blank, and muscle flashcards",
  prefix: "msk-",
  comment: "// Built by src/build-exams.mjs from the MSK lecture quizzes, on the Exam 2 page's engine. Edit the sources, not this file.",
  lectures: MSK_LECS.map((name, i) => ({n: i + 1, ready: true, short: "MSK " + (i + 1), chip: `MSK ${i + 1} · ${name}`})),
  questions: msk.questions, blanks: msk.blanks, muscles: msk.muscles, migrate: mskMigrate,
}));
console.log(`wrote exam-1/msk.html: ${msk.questions.length} questions, ${msk.blanks.length} sentences, ${msk.muscles.length} muscle cards`);

// ---------- Exam 3: Cardio ----------
const C = new Function(read("src/exam-3-cardio/cardio-data.js") + ";return {LECTURES,TOPICS,MCQ,BLANKS,CARDS}")();
const topic = x => C.TOPICS[x.l][x.t];
// Guard against the "longest answer is right" tell: by chance the answer is the longest option about 1 time in 4.
{
  const single = C.MCQ.filter(q => !Array.isArray(q.c));
  const longest = single.filter(q => q.c.length > Math.max(...q.w.map(w => w.length)));
  const share = longest.length / single.length;
  const multi = C.MCQ.filter(q => Array.isArray(q.c));
  const avg = a => a.reduce((n, s) => n + s.length, 0) / a.length;
  const right = avg(multi.flatMap(q => q.c)), wrong = avg(multi.flatMap(q => q.w));
  if (share > 0.35) console.warn(`warning: in ${Math.round(share * 100)}% of Exam 3 questions the answer is the longest option: ${longest.map(q => q.id).join(", ")}`);
  if (right > wrong * 1.2) console.warn(`warning: Exam 3 select-all answers average ${Math.round(right)} characters, wrong choices ${Math.round(wrong)}`);
}
const cq = C.MCQ.map(q => {
  const o = {l: q.l, t: topic(q).name, q: q.q, c: q.c, w: q.w, e: q.e, lo: topic(q).los[q.lo]};
  if (q.k === "deep") o.deep = true;
  if (q.said) o.said = q.said;
  if (q.note) o.note = q.note;
  return o;
});
const cb = C.BLANKS.map(b => {
  const o = {l: b.l, t: topic(b).name, s: b.s};
  if (b.said) o.said = b.said;
  if (b.note) o.note = b.note;
  return o;
});
const qk = q => q.deep ? "d:" + q.q + "|" + (Array.isArray(q.c) ? q.c[0] : q.c) : "q:" + q.q;
const cardioIds = [...C.MCQ.map((q, i) => [q.id, qk(cq[i])]), ...C.BLANKS.map(b => [b.id, "b:" + b.s])];
// carry over flags and misses from the old Exam 3 page (cardio-prog: {flags:{id:time}, missed:{id:time}})
const cardioMigrate = `(function(){try{if(localStorage.getItem('cardio-v2-flags')||localStorage.getItem('cardio-v2-missed'))return;
  const p=JSON.parse(localStorage.getItem('cardio-prog')||'null');if(!p)return;const M=new Map(${js(cardioIds)});
  const conv=o=>Object.keys(o||{}).map(k=>M.get(k)).filter(Boolean);
  const f=conv(p.flags),m=conv(p.missed);if(f.length)localStorage.setItem('cardio-v2-flags',JSON.stringify(f));if(m.length)localStorage.setItem('cardio-v2-missed',JSON.stringify(m))}catch(e){}})();\n`;

// on the practice page, a link to the notes page that only the owner's sign-in reveals
const plainBlank = t => t.replace(/\[\[([^\]]+)\]\]/g, (_, a) => a.split("|")[0]);
// each exam's note box script: practice-page key -> question id, question id -> question text, and its notes page
const noteScript = (ids, snaps, notesPath) => read("src/exam-3-cardio/notes-inline.js")
  .replace("/*NOTE_IDS*/", () => js(ids.map(([id, key]) => [key, id])))
  .replace("/*NOTE_SNAPS*/", () => js(snaps))
  .split("/exam-3/notes").join(notesPath);
const noteInline = noteScript(cardioIds, [...C.MCQ.map(q => [q.id, q.q]), ...C.BLANKS.map(b => [b.id, plainBlank(b.s)])], "/exam-3/notes");
const labFigs = read("src/exam-3-cardio/labfigs-inline.js");
// owner-only extras on a practice page: the notes link, each question's note box, and the lab Identification loader
const ownerLink = (html, o = {notes: "/exam-3/notes", inline: noteInline, exam: 3}) => swap(html, "  </header>\n\n  <div class=\"bar\">",
  `    <a class="btn" id="notes-link" href="${o.notes}" hidden style="margin-top:12px;display:inline-flex;text-decoration:none">Question notes</a>
  </header>
  <script>(function(){const show=u=>{const a=document.getElementById("notes-link");if(a)a.hidden=!(u&&u.id==="a1be1e0f-896a-49c9-b997-a06979110fae")};
  addEventListener("a403-auth",e=>show(e.detail));if(window.a403Sync&&a403Sync.ready())show(a403Sync.user())})();</script>
  <script>${o.inline}</script>
  <script>window.A403_LAB_EXAM=${o.exam}</script>
  <script>${labFigs}</script>

  <div class="bar">`)
  // each question's note box hangs off its Flag button
  .split("function wireFlag(){const b=$('#flag');if(!b)return;").join("function wireFlag(){const b=$('#flag');if(!b)return;if(window.a403Note)a403Note(b);");
writeFileSync(new URL("exam-3/cardio.html", root), ownerLink(page({
  title: "Cardio Exam 3 Practice",
  sub: "Anatomy 403 · cardiovascular and respiratory · built from Dr. Fox's slides, learning objectives and lecture recordings",
  prefix: "cardio-v2-",
  comment: "// Built by src/build-exams.mjs from src/exam-3-cardio/cardio-data.js, on the Exam 2 page's engine. Edit the sources, not this file.",
  lectures: C.LECTURES.map(L => ({n: L.n, ready: L.ready, short: L.short || "Cardio " + L.n,
    chip: L.short || (L.ready ? `Cardio ${L.n} · ${L.name}` : `Cardio ${L.n} · coming soon`)})),
  questions: cq, blanks: cb, cardLabel: "Study cards", cardKind: "study card",
  muscles: C.CARDS.map(c => ({l: c.l, g: c.g, n: c.n, f: c.f, key: "m:" + c.l + "|" + c.n})), migrate: cardioMigrate, matching: true,
})));
console.log(`wrote exam-3/cardio.html: ${cq.length} questions, ${cb.length} sentences, ${C.CARDS.length} study cards`);

// the owner-only notes page: every Exam 3 question and sentence by its id, with notes saved through /api/notes
const noteItems = [
  ...C.MCQ.map(q => ({id: q.id, kind: "mcq", l: q.l, topic: topic(q).name, q: q.q, c: q.c, w: q.w, e: q.e})),
  ...C.BLANKS.map(b => ({id: b.id, kind: "blank", l: b.l, topic: topic(b).name, s: b.s, e: b.e})),
];
writeFileSync(new URL("exam-3/notes.html", root), read("src/exam-3-cardio/notes-page.html")
  .replace("/*LECTURES*/", () => js(C.LECTURES))
  .replace("/*ITEMS*/", () => js(noteItems)));
console.log(`wrote exam-3/notes.html: ${noteItems.length} items`);

// ---------- Exam 4: GI, reproductive, integument, endocrine and embryology ----------
const G = new Function(read("src/exam-4-gi/exam4-data.js") + ";return {LECTURES,TOPICS,MCQ,BLANKS}")();
const gtopic = x => G.TOPICS[x.l][x.t];
// same "longest answer is right" guard as Exam 3
{
  const single = G.MCQ.filter(q => !Array.isArray(q.c));
  const longest = single.filter(q => q.c.length > Math.max(...q.w.map(w => w.length)));
  const share = longest.length / single.length;
  const multi = G.MCQ.filter(q => Array.isArray(q.c));
  const avg = a => a.reduce((n, s) => n + s.length, 0) / a.length;
  const right = avg(multi.flatMap(q => q.c)), wrong = avg(multi.flatMap(q => q.w));
  if (share > 0.35) console.warn(`warning: in ${Math.round(share * 100)}% of Exam 4 questions the answer is the longest option: ${longest.map(q => q.id).join(", ")}`);
  if (right > wrong * 1.2) console.warn(`warning: Exam 4 select-all answers average ${Math.round(right)} characters, wrong choices ${Math.round(wrong)}`);
}
const gq = G.MCQ.map(q => {
  const o = {l: q.l, t: gtopic(q).name, q: q.q, c: q.c, w: q.w, e: q.e, lo: gtopic(q).los[q.lo]};
  if (q.k === "deep") o.deep = true;
  if (q.said) o.said = q.said;
  if (q.note) o.note = q.note;
  return o;
});
const gb = G.BLANKS.map(b => {
  const o = {l: b.l, t: gtopic(b).name, s: b.s};
  if (b.said) o.said = b.said;
  if (b.note) o.note = b.note;
  return o;
});
const gk = q => q.deep ? "d:" + q.q + "|" + (Array.isArray(q.c) ? q.c[0] : q.c) : "q:" + q.q;
const giIds = [...G.MCQ.map((q, i) => [q.id, gk(gq[i])]), ...G.BLANKS.map(b => [b.id, "b:" + b.s])];
const giNotes = noteScript(giIds, [...G.MCQ.map(q => [q.id, q.q]), ...G.BLANKS.map(b => [b.id, plainBlank(b.s)])], "/exam-4/notes");
writeFileSync(new URL("exam-4/gi.html", root), ownerLink(page({
  title: "GI & Repro Exam 4 Practice",
  sub: "Anatomy 403 · GI, reproductive, integument, endocrine and embryology · built from Dr. Brzezinski's slides, learning objectives and lecture recordings",
  prefix: "gi-",
  comment: "// Built by src/build-exams.mjs from src/exam-4-gi/exam4-data.js, on the Exam 2 page's engine. Edit the sources, not this file.",
  lectures: G.LECTURES.map(L => ({n: L.n, ready: L.ready, short: L.short || "Exam 4 · L" + L.n,
    chip: L.short || (L.ready ? `Lecture ${L.n} · ${L.name}` : `Lecture ${L.n} · coming soon`)})),
  questions: gq, blanks: gb, muscles: [], matching: true,
}), {notes: "/exam-4/notes", inline: giNotes, exam: 4}));
console.log(`wrote exam-4/gi.html: ${gq.length} questions, ${gb.length} sentences`);

// Exam 4's owner-only notes page, from the Exam 3 template
const giItems = [
  ...G.MCQ.map(q => ({id: q.id, kind: "mcq", l: q.l, topic: gtopic(q).name, q: q.q, c: q.c, w: q.w, e: q.e})),
  ...G.BLANKS.map(b => ({id: b.id, kind: "blank", l: b.l, topic: gtopic(b).name, s: b.s, e: b.e})),
];
writeFileSync(new URL("exam-4/notes.html", root), read("src/exam-3-cardio/notes-page.html")
  .split("Exam 3").join("Exam 4").split("/exam-3/cardio").join("/exam-4/gi").split("/exam-3/notes").join("/exam-4/notes")
  .split("exam-3/notes.html").join("exam-4/notes.html")
  .split("Cardio ").join("Exam 4 lecture ").replace("const NEWRE=/Exam 4 lecture |any lecture/;", "const NEWRE=/Exam 4/;")
  .replace('"New question, any lecture"', '"New question, any Exam 4 lecture"')
  .replace("/*LECTURES*/", () => js(G.LECTURES))
  .replace("/*ITEMS*/", () => js(giItems)));
console.log(`wrote exam-4/notes.html: ${giItems.length} items`);

// ---------- the home page's manifest: every exam, its lectures and how much each holds ----------
// Exam dates: set "date" (YYYY-MM-DD) to show "In N days" on the home page. Status: "current" is the exam you're studying for now,
// "upcoming" exams are listed as coming next, "past" ones are folded away.
const NEURO_LECS = ["Brain", "Spinal cord and nerves", "Brain stem and cranial nerves", "Motor systems and autonomics", "Special senses", "Diencephalon, cortex and limbic system"];
const neuroData = (() => {
  const s = neuro.slice(dataStart + "<script>".length, engineStart);
  return new Function(s + ";return {QUESTIONS,BLANKS,FIGS}")();
})();
const count = (arr, l, key = "l") => arr.filter(x => x[key] === l).length;
const manifest = [
  {n: 1, path: "/exam-1/msk", prefix: "msk-", name: "Musculoskeletal", short: "MSK", status: "past", date: null,
    lectures: MSK_LECS.map((name, i) => ({n: i + 1, name, ready: true, q: count(msk.questions, i + 1), b: count(msk.blanks, i + 1), m: count(msk.muscles, i + 1)}))},
  {n: 2, path: "/exam-2/neuro", prefix: "neuro2-", name: "Neuroanatomy", short: "Neuro", status: "past", date: null,
    lectures: NEURO_LECS.map((name, i) => ({n: i + 1, name, ready: true, q: count(neuroData.QUESTIONS, i + 1), b: count(neuroData.BLANKS, i + 1), f: count(neuroData.FIGS, i + 1, "lec")}))},
  {n: 3, path: "/exam-3/cardio", prefix: "cardio-v2-", name: "Cardiovascular and respiratory", short: "Cardio", status: "past", date: "2026-11-16",
    lectures: C.LECTURES.map(L => ({n: L.n, name: L.ready ? L.name : "", short: L.short, ready: L.ready, q: count(cq, L.n), b: count(cb, L.n)}))},
  {n: 4, path: "/exam-4/gi", prefix: "gi-", name: "GI, reproductive, endocrine and integumentary", short: "GI & Repro", status: "current", date: null,
    lectures: G.LECTURES.map(L => ({n: L.n, name: L.ready ? L.name : "", short: L.short, ready: L.ready, q: count(gq, L.n), b: count(gb, L.n)}))},
];
writeFileSync(new URL("assets/exams.js", root),
  "// Generated by src/build-exams.mjs: the exams, their lectures and item counts, for the home page.\nwindow.A403_EXAMS=" + JSON.stringify(manifest) + ";\n");
// the home page's flashcard deck: short single-answer questions from the current exam (Exam 4 data), spread across its lectures
{
  const cur = manifest.find(e => e.status === "current");
  const pool = G.MCQ.filter(x => x.c && !/\b(ALL|NOT|EXCEPT|FALSE)\b/.test(x.q) && x.q.length <= 95 && x.c.length <= 48);
  const step = Math.max(1, Math.floor(pool.length / 24));
  const cards = pool.filter((_, i) => i % step === 0).slice(0, 24).map(x => ({q: x.q, a: x.c, l: (G.LECTURES.find(L => L.n === x.l) || {}).short || ""}));
  writeFileSync(new URL("assets/exams.js", root), readFileSync(new URL("assets/exams.js", root), "utf8") +
    "window.A403_DECK=" + JSON.stringify({n: cur.n, path: cur.path, short: cur.short, cards}) + ";\n");
  console.log("wrote the home deck:", cards.length, "cards from Exam", cur.n);
}
console.log("wrote assets/exams.js:", manifest.map(e => e.short + " " + e.lectures.map(l => l.q + l.b).join("/")).join(", "));
