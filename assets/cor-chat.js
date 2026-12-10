// A little chat with Cor in the lower right of every page, for the two accounts /api/cor allows (the server decides;
// this only asks it). Sends the conversation plus the page title and the question on screen. The conversation is kept
// for this tab (sessionStorage), so it carries across pages. Needs /assets/sync.js (a403Sync) for the sign-in token.
(function () {
  if (!window.a403Sync || document.getElementById("cor-btn")) return;
  const KEY = "a403-cor-chat";
  let msgs = []; try { msgs = JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) {}
  let built = false, busy = false, checked = null;

  const css = document.createElement("style");
  css.textContent = `
#cor-btn{position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:max(20px,env(safe-area-inset-bottom,0px));z-index:60;min-width:62px;height:62px;padding:0 9px;border-radius:999px;border:2px solid var(--x-stage-3);background:var(--x-surface-2);display:flex;align-items:center;cursor:pointer;color:var(--x-ink);font:600 .95rem var(--x-font,system-ui);transition:transform .25s var(--x-ease,ease),border-color .4s ease,background-color .4s ease}
#cor-btn:hover,#cor-btn:focus-visible{font-weight:700;transform:translateY(-2px)}
#cor-btn .lab{max-width:0;opacity:0;overflow:hidden;white-space:nowrap;transition:max-width .6s var(--x-ease,ease),opacity .4s ease .1s,padding .6s var(--x-ease,ease)}
#cor-btn .lab span{color:var(--x-ink);font-weight:700}
#cor-btn:hover .lab,#cor-btn:focus-visible .lab{max-width:220px;opacity:1;padding:0 10px 0 8px}
#cor-btn img{flex:none;width:40px;height:40px;image-rendering:pixelated;transform-origin:50% 100%;animation:cor-idle 7s steps(1,end) infinite}
#cor-btn::after{content:"";position:absolute;bottom:9px;right:18px;width:26px;height:4px;border-radius:50%;background:rgba(60,45,20,.2);z-index:-1}
@keyframes cor-idle{0.0%{transform:translateY(0) scale(1)}7.1%{transform:translateY(1px) scale(1.04,.95)}14.3%{transform:translateY(0) scale(1)}21.4%{transform:translateY(1px) scale(1.04,.95)}28.6%{transform:translateY(0) scale(1)}35.7%{transform:translateY(1px) scale(1.04,.95)}42.9%{transform:translateY(0) scale(1)}50.0%{transform:translateY(1px) scale(1.04,.95)}57.1%{transform:translateY(0) scale(1)}64.3%{transform:translateY(1px) scale(1.04,.95)}71.4%{transform:translateY(0) scale(1)}78.6%{transform:translateY(1px) scale(1.04,.95)}85.7%{transform:translateY(1px) scale(1.06,.92)}89%{transform:translateY(-5px) scale(.96,1.05)}92.8%{transform:translateY(-2px) scale(1)}96.4%{transform:translateY(1px) scale(1.05,.94)}100%{transform:translateY(0) scale(1)}}
#cor-btn:focus-visible,.cor button:focus-visible,.cor textarea:focus-visible{outline:2px solid var(--x-ink);outline-offset:2px}
.cor{position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:max(20px,env(safe-area-inset-bottom,0px));z-index:61;width:min(380px,calc(100vw - 24px));height:min(600px,calc(100vh - 40px));display:flex;flex-direction:column;border-radius:var(--x-r-xl,24px);background:var(--x-surface);border:1px solid var(--x-line);color:var(--x-ink);font-family:var(--x-font,system-ui);box-shadow:0 24px 60px -24px rgba(60,45,20,.35);overflow:hidden}
.cor[hidden]{display:none}
.cor-head{display:flex;align-items:center;gap:12px;padding:14px 14px 12px 16px;border-bottom:1px solid var(--x-line)}
.cor-head img{width:40px;height:40px;image-rendering:pixelated;flex:none}
.cor-head b{display:block;font-size:1.05rem;font-weight:700}
.cor-head span{display:block;font-size:.82rem;color:var(--x-muted)}
.cor-head .x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:0;background:var(--x-surface-2);color:var(--x-ink);font-size:1.1rem;cursor:pointer}
.cor-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.cor-m{max-width:85%;padding:10px 13px;border-radius:16px;font-size:.95rem;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.cor-m.u{align-self:flex-end;background:var(--x-primary);color:var(--x-on-primary);border-bottom-right-radius:6px}
.cor-m.a{align-self:flex-start;background:var(--x-surface-2);border-bottom-left-radius:6px}
.cor-m.err{align-self:flex-start;background:var(--x-bad-wash,rgba(240,82,92,.15));color:var(--x-bad-ink,#FF8F96)}
.cor-m.wait{display:flex;gap:10px;align-items:center;padding:11px 14px}
.cor-orb{flex:none;width:24px;height:24px}
.cor-say{font-weight:600;background:linear-gradient(90deg,var(--x-muted) 0%,var(--x-muted) 40%,var(--x-ink) 50%,var(--x-muted) 60%,var(--x-muted) 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:cor-shine 2s linear infinite;transition:opacity .25s ease}
@keyframes cor-shine{from{background-position:100% 0}to{background-position:-50% 0}}
.cor-m.typing::after{content:"";display:inline-block;width:2px;height:1em;margin-left:2px;vertical-align:-2px;background:var(--x-orange,#FFB162);animation:cor-caret 1s steps(1) infinite}
@keyframes cor-caret{50%{opacity:0}}
.cor-w{animation:cor-in .35s ease-out}
@keyframes cor-in{from{opacity:0;filter:blur(2px)}}
.cor-hi{margin:auto 0 0;color:var(--x-muted);font-size:.92rem;line-height:1.45}
.cor-form{display:flex;gap:8px;align-items:flex-end;padding:12px;border-top:1px solid var(--x-line)}
.cor-form textarea{flex:1;min-height:44px;max-height:120px;resize:none;padding:11px 14px;border-radius:14px;border:2px solid transparent;background:var(--x-surface-2);color:inherit;font:500 .95rem/1.35 var(--x-font,system-ui)}
.cor-form textarea:focus{outline:none;border-color:var(--x-primary)}
.cor-form button{flex:none;min-height:44px;padding:0 18px;border-radius:999px;border:0;background:var(--x-primary);color:var(--x-on-primary);font:600 .95rem var(--x-font,system-ui);cursor:pointer}
.cor-form button:disabled{opacity:.5;cursor:default}
@media (prefers-reduced-motion: reduce){#cor-btn,#cor-btn .lab{transition:none}#cor-btn img{animation:none}.cor-say{animation:none}.cor-say{color:var(--x-muted);background:none}.cor-m.typing::after{animation:none}.cor-w{animation:none}}`;
  document.head.appendChild(css);

  const btn = document.createElement("button");
  btn.id = "cor-btn"; btn.type = "button"; btn.hidden = true;
  btn.setAttribute("aria-label", "Chat with Cor"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<span class="lab" aria-hidden="true">Cor <span>– AI study buddy</span></span><img src="/assets/cor.png" alt="">';
  document.body.appendChild(btn);
  let panel, log, ta, send;

  async function token() { const sb = await a403Sync.client(); const { data } = await sb.auth.getSession(); return data.session && data.session.access_token; }
  async function check() {
    const t = await token().catch(() => null);
    if (!t) { btn.hidden = true; if (panel) panel.hidden = true; return; }
    const r = await fetch("/api/cor", { cache: "no-store", headers: { authorization: "Bearer " + t } }).catch(() => null);
    const j = r && r.ok ? await r.json().catch(() => ({})) : {};
    btn.hidden = !j.ok; if (!j.ok && panel) panel.hidden = true;
  }
  const recheck = () => { checked = check(); };
  addEventListener("a403-auth", recheck);
  if (a403Sync.ready()) recheck();

  function build() {
    built = true;
    panel = document.createElement("section");
    panel.className = "cor"; panel.id = "cor-panel"; panel.hidden = true; panel.setAttribute("aria-label", "Chat with Cor");
    panel.innerHTML = '<div class="cor-head"><img src="/assets/cor.png" alt=""><div><b>Cor</b><span>Your anatomy study buddy</span></div><button class="x" type="button" aria-label="Close the chat">✕</button></div>' +
      '<div class="cor-log" aria-live="polite"></div>' +
      '<form class="cor-form"><textarea rows="1" placeholder="Ask Cor anything" aria-label="Message Cor"></textarea><button type="submit">Send</button></form>';
    document.body.appendChild(panel);
    btn.setAttribute("aria-controls", "cor-panel");
    log = panel.querySelector(".cor-log"); ta = panel.querySelector("textarea"); send = panel.querySelector(".cor-form button");
    panel.querySelector(".x").addEventListener("click", () => toggle(false));
    panel.querySelector("form").addEventListener("submit", e => { e.preventDefault(); ask(); });
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(); } });
    ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight) + "px"; });
    panel.addEventListener("keydown", e => { if (e.key === "Escape") { toggle(false); btn.focus(); } });
    render();
  }
  // 3D breathing orb: points on a sphere (golden-angle spiral), turned and drawn nearest-largest; stops when its bubble leaves the page
  function orb(c) {
    const N = 72, pts = [], px = 24, dpr = Math.min(devicePixelRatio || 1, 3), g = c.getContext("2d");
    c.width = c.height = px * dpr; g.scale(dpr, dpr);
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const col = getComputedStyle(c).getPropertyValue("--x-accent").trim() || "#c4553d", still = matchMedia("(prefers-reduced-motion: reduce)").matches, t0 = performance.now();
    const frame = now => {
      if (!c.isConnected) return;
      const t = (now - t0) / 1000, breath = .5 - .5 * Math.cos(t * Math.PI * 2 / 3.4), R = px * (.3 + .1 * breath);
      const ry = t * .7, cy = Math.cos(ry), sy = Math.sin(ry), tx = .45, cx = Math.cos(tx), sx = Math.sin(tx);
      g.clearRect(0, 0, px, px); g.fillStyle = col;
      pts.map(([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; return [x1, y1, z2]; })
        .sort((a, b) => a[2] - b[2])
        .forEach(([x, y, z]) => { const d = (z + 1) / 2, p = 1 + z * .18; g.globalAlpha = (.18 + .82 * d) * (.55 + .45 * breath); g.beginPath(); g.arc(px / 2 + x * R * p, px / 2 + y * R * p, .32 + .43 * d, 0, 7); g.fill(); });
      if (!still) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function bubble(cls, text) { const d = document.createElement("div"); d.className = "cor-m " + cls; d.textContent = text; log.appendChild(d); return d; }
  function render() {
    log.textContent = "";
    if (!msgs.length) { const p = document.createElement("p"); p.className = "cor-hi"; p.textContent = "Hi, I'm Cor. Ask me about any structure, or about the question on your screen, and I'll help you work it out."; log.appendChild(p); }
    msgs.forEach(m => bubble(m.role === "user" ? "u" : "a", m.content));
    log.scrollTop = log.scrollHeight;
  }
  // The chat grows out of the pill: the panel sits over the button and opens from the pill's exact shape
  // (clip-path inset with the pill's rounding), then shrinks back into it on close.
  let morph = null;
  function toggle(open) {
    if (open && !built) build();
    if (!panel || open === !panel.hidden) return;
    btn.setAttribute("aria-expanded", String(open));
    if (morph) morph.cancel();
    panel && [...panel.children].forEach(el => el.getAnimations().forEach(x => x.cancel()));
    panel.hidden = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const p = panel.getBoundingClientRect(), b = btn.getBoundingClientRect();
    const pill = `inset(${b.top - p.top}px ${p.right - b.right}px ${p.bottom - b.bottom}px ${b.left - p.left}px round ${b.height / 2}px)`;
    const full = "inset(0px 0px 0px 0px round 24px)", ease = "cubic-bezier(0.16,1,0.3,1)";
    if (open) {
      if (!still) {
        morph = panel.animate([{ clipPath: pill }, { clipPath: full }], { duration: 520, easing: ease });
        [...panel.children].forEach(el => el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
          { duration: 320, delay: 160, easing: ease, fill: "backwards" }));
      }
      log.scrollTop = log.scrollHeight; ta.focus();
    } else {
      if (still) { panel.hidden = true; return; }
      // close: the contents fade first, then the window eases down into the pill and dissolves into it,
      // and the pill gives a small bounce as it "catches" the chat
      const fades = [...panel.children].map(el => el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(6px) scale(.98)" }],
        { duration: 160, easing: "cubic-bezier(0.4,0,1,1)", fill: "forwards" }));
      morph = panel.animate([
        { clipPath: full, opacity: 1 },
        { clipPath: pill, opacity: 1, offset: 0.82 },
        { clipPath: pill, opacity: 0 },
      ], { duration: 460, delay: 60, easing: "cubic-bezier(0.65,0,0.35,1)", fill: "forwards" });
      morph.onfinish = () => {
        panel.hidden = true; morph.cancel(); morph = null; fades.forEach(f => f.cancel());
        btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
      };
    }
  }
  btn.addEventListener("click", () => toggle(!panel || panel.hidden));

  function onScreen() {
    const el = document.querySelector(".card .q, .card.flash .front, .card .fig-title, .deck .fq");
    return el ? el.innerText.trim().slice(0, 1500) : "";
  }
  async function ask() {
    const text = ta.value.trim();
    if (!text || busy) return;
    busy = true; send.disabled = true; ta.value = ""; ta.style.height = "";
    msgs.push({ role: "user", content: text }); render();
    const wait = bubble("a wait", "");
    // thinking: a 3D dot sphere turning slowly and breathing in and out, beside a shimmering status that cycles through what Cor is doing
    wait.innerHTML = '<canvas class="cor-orb" aria-hidden="true"></canvas><span class="cor-say">Thinking</span>'; wait.setAttribute("role", "status");
    const say = wait.querySelector(".cor-say"), steps = ["Thinking", "Checking the slides", "Reading the lecture", "Tracing the anatomy", "Putting it together"];
    let step = 0;
    orb(wait.querySelector(".cor-orb"));
    const cycle = setInterval(() => {
      if (!wait.isConnected) return clearInterval(cycle);
      say.style.opacity = 0;
      setTimeout(() => { say.textContent = steps[step = (step + 1) % steps.length]; say.style.opacity = 1; }, 250);
    }, 2200); log.scrollTop = log.scrollHeight;
    try {
      const r = await fetch("/api/cor", { method: "POST", cache: "no-store",
        headers: { "content-type": "application/json", authorization: "Bearer " + await token() },
        body: JSON.stringify({ messages: msgs.slice(-20), page: { title: document.title, question: onScreen() } }) });
      if (!r.ok || !r.body || /json/.test(r.headers.get("content-type") || "")) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || "Cor couldn't answer just now.");
      }
      // Stream like the big chat apps: text arrives in bursts, so reveal it at a steady pace with a caret,
      // and only follow it down while the reader is at the bottom.
      let out = null, got = "", shown = 0, done = false;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const atBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 40;
      // Reveal at a reading pace (about 75 characters a second, word by word, each word fading in),
      // speeding up only when the model is far ahead, so a long answer never lags by more than a few seconds.
      let last = performance.now(), budget = 0;
      const finished = new Promise(resolve => {
        (function tick(now) {
          now = now || performance.now();
          const left = got.length - shown;
          if (left > 0) {
            if (!out) { wait.remove(); out = bubble("a typing", ""); }
            budget += (now - last) / 1000 * (still ? 1e9 : Math.max(75, left / 3));
            let next = shown;
            while (next < got.length && budget >= 1) {
              const m = /^\s*\S+/.exec(got.slice(next));
              if (!m || (!done && next + m[0].length >= got.length)) break; // wait for the word to finish arriving
              next += m[0].length; budget -= m[0].length;
            }
            if (done && next === shown && budget >= 1) next = got.length;
            if (next > shown) {
              const follow = atBottom(), w = document.createElement("span");
              w.className = "cor-w"; w.textContent = got.slice(shown, next); out.appendChild(w); shown = next;
              if (follow) log.scrollTop = log.scrollHeight;
            }
          } else budget = 0;
          last = now;
          if (done && shown >= got.length) { if (out) out.textContent = got; return resolve(); }
          requestAnimationFrame(tick);
        })();
      });
      const reader = r.body.getReader(), dec = new TextDecoder();
      try {
        for (;;) {
          const { value, done: end } = await reader.read();
          if (end) break;
          got += dec.decode(value, { stream: true });
        }
        got += dec.decode();
      } finally { done = true; }
      await finished;
      if (out) out.classList.remove("typing");
      if (!got.trim()) throw new Error("Cor came back empty-handed. Try again.");
      msgs.push({ role: "assistant", content: got });
      try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))); } catch (e) {}
    } catch (e) {
      wait.remove(); msgs.pop(); ta.value = text; render(); bubble("err", e.message || "Cor couldn't answer just now.");
    } finally { busy = false; send.disabled = false; log.scrollTop = log.scrollHeight; }
  }
})();
