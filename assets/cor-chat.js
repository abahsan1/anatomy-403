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
#cor-btn{position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:max(20px,env(safe-area-inset-bottom,0px));z-index:60;min-width:62px;height:62px;padding:0 9px;border-radius:999px;border:2px solid var(--x-stage-3,#2F2B36);background:var(--x-surface-2,#24212A);display:flex;align-items:center;cursor:pointer;color:var(--x-ink,#F5F3F0);font:600 .95rem var(--x-font,system-ui);transition:transform .25s var(--x-ease,ease),border-color .4s ease,background-color .4s ease}
#cor-btn:hover,#cor-btn:focus-visible{border-color:var(--x-orange,#FF8A3D);background:#C2560F;color:#fff;font-weight:700;transform:translateY(-2px)}
#cor-btn .lab{max-width:0;opacity:0;overflow:hidden;white-space:nowrap;transition:max-width .6s var(--x-ease,ease),opacity .4s ease .1s,padding .6s var(--x-ease,ease)}
#cor-btn .lab span{color:#fff;font-weight:700}
#cor-btn:hover .lab,#cor-btn:focus-visible .lab{max-width:220px;opacity:1;padding:0 10px 0 8px}
#cor-btn img{flex:none;width:40px;height:40px;image-rendering:pixelated;transform-origin:50% 100%;animation:cor-idle 7s steps(1,end) infinite}
#cor-btn::after{content:"";position:absolute;bottom:9px;right:18px;width:26px;height:4px;border-radius:50%;background:rgba(0,0,0,.35);z-index:-1}
@keyframes cor-idle{0.0%{transform:translateY(0) scale(1)}7.1%{transform:translateY(1px) scale(1.04,.95)}14.3%{transform:translateY(0) scale(1)}21.4%{transform:translateY(1px) scale(1.04,.95)}28.6%{transform:translateY(0) scale(1)}35.7%{transform:translateY(1px) scale(1.04,.95)}42.9%{transform:translateY(0) scale(1)}50.0%{transform:translateY(1px) scale(1.04,.95)}57.1%{transform:translateY(0) scale(1)}64.3%{transform:translateY(1px) scale(1.04,.95)}71.4%{transform:translateY(0) scale(1)}78.6%{transform:translateY(1px) scale(1.04,.95)}85.7%{transform:translateY(1px) scale(1.06,.92)}89%{transform:translateY(-5px) scale(.96,1.05)}92.8%{transform:translateY(-2px) scale(1)}96.4%{transform:translateY(1px) scale(1.05,.94)}100%{transform:translateY(0) scale(1)}}
#cor-btn:focus-visible,.cor button:focus-visible,.cor textarea:focus-visible{outline:2px solid var(--x-ink,#fff);outline-offset:2px}
.cor{position:fixed;right:max(20px,env(safe-area-inset-right,0px));bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 76px);z-index:61;width:min(380px,calc(100vw - 24px));height:min(540px,calc(100vh - 120px));display:flex;flex-direction:column;border-radius:var(--x-r-xl,24px);background:var(--x-surface,#19171D);border:1px solid var(--x-line,rgba(255,255,255,.07));color:var(--x-ink,#F5F3F0);font-family:var(--x-font,system-ui);box-shadow:0 24px 60px -24px rgba(0,0,0,.7);overflow:hidden}
.cor[hidden]{display:none}
.cor-head{display:flex;align-items:center;gap:12px;padding:14px 14px 12px 16px;border-bottom:1px solid var(--x-line,rgba(255,255,255,.07))}
.cor-head img{width:40px;height:40px;image-rendering:pixelated;flex:none}
.cor-head b{display:block;font-size:1.05rem;font-weight:700}
.cor-head span{display:block;font-size:.82rem;color:var(--x-muted,#ADA8B3)}
.cor-head .x{margin-left:auto;width:36px;height:36px;border-radius:50%;border:0;background:var(--x-surface-2,#24212A);color:var(--x-ink,#fff);font-size:1.1rem;cursor:pointer}
.cor-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.cor-m{max-width:85%;padding:10px 13px;border-radius:16px;font-size:.95rem;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.cor-m.u{align-self:flex-end;background:var(--x-primary,#0B7F76);color:#fff;border-bottom-right-radius:6px}
.cor-m.a{align-self:flex-start;background:var(--x-surface-2,#24212A);border-bottom-left-radius:6px}
.cor-m.err{align-self:flex-start;background:var(--x-bad-wash,rgba(240,82,92,.15));color:var(--x-bad-ink,#FF8F96)}
.cor-m.wait{display:flex;gap:5px;align-items:center;padding:14px 16px}
.cor-m.wait i{width:7px;height:7px;border-radius:50%;background:var(--x-accent,#5FD9CC);animation:cor-dot 1.1s cubic-bezier(.16,1,.3,1) infinite}
.cor-m.wait i:nth-child(2){animation-delay:.15s}.cor-m.wait i:nth-child(3){animation-delay:.3s}
.cor-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@keyframes cor-dot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-5px);opacity:1}}
.cor-m.typing::after{content:"";display:inline-block;width:2px;height:1em;margin-left:2px;vertical-align:-2px;background:var(--x-orange,#FF8A3D);animation:cor-caret 1s steps(1) infinite}
@keyframes cor-caret{50%{opacity:0}}
.cor-w{animation:cor-in .35s ease-out}
@keyframes cor-in{from{opacity:0;filter:blur(2px)}}
.cor-hi{margin:auto 0 0;color:var(--x-muted,#ADA8B3);font-size:.92rem;line-height:1.45}
.cor-form{display:flex;gap:8px;align-items:flex-end;padding:12px;border-top:1px solid var(--x-line,rgba(255,255,255,.07))}
.cor-form textarea{flex:1;min-height:44px;max-height:120px;resize:none;padding:11px 14px;border-radius:14px;border:2px solid transparent;background:var(--x-surface-2,#24212A);color:inherit;font:500 .95rem/1.35 var(--x-font,system-ui)}
.cor-form textarea:focus{outline:none;border-color:var(--x-primary,#0B7F76)}
.cor-form button{flex:none;min-height:44px;padding:0 18px;border-radius:999px;border:0;background:var(--x-primary,#0B7F76);color:#fff;font:600 .95rem var(--x-font,system-ui);cursor:pointer}
.cor-form button:disabled{opacity:.5;cursor:default}
@media (prefers-reduced-motion: reduce){#cor-btn,#cor-btn .lab{transition:none}#cor-btn img{animation:none}.cor-m.wait i{animation:none;opacity:.8}.cor-m.typing::after{animation:none}.cor-w{animation:none}}`;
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
  function bubble(cls, text) { const d = document.createElement("div"); d.className = "cor-m " + cls; d.textContent = text; log.appendChild(d); return d; }
  function render() {
    log.textContent = "";
    if (!msgs.length) { const p = document.createElement("p"); p.className = "cor-hi"; p.textContent = "Hi, I'm Cor. Ask me about any structure, or about the question on your screen, and I'll help you work it out."; log.appendChild(p); }
    msgs.forEach(m => bubble(m.role === "user" ? "u" : "a", m.content));
    log.scrollTop = log.scrollHeight;
  }
  function toggle(open) {
    if (open && !built) build();
    if (!panel) return;
    panel.hidden = !open; btn.setAttribute("aria-expanded", String(open));
    if (open) { log.scrollTop = log.scrollHeight; ta.focus(); }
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
    const wait = bubble("a wait", ""); wait.innerHTML = '<span class="cor-sr">Cor is thinking</span><i></i><i></i><i></i>'; wait.setAttribute("role", "status"); log.scrollTop = log.scrollHeight;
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
