// Home hero: a stack of flashcards from the current exam (window.A403_DECK, written by src/build-exams.mjs).
// Tap or press the card to flip it to the answer; "Next card" sends it to the back of the stack. Starts on a random card.
(function () {
  const D = window.A403_DECK, root = document.getElementById("deck");
  if (!D || !D.cards.length || !root) return;
  const card = root.querySelector(".flip"), q = root.querySelector(".fq"), a = root.querySelector(".fa"),
    lq = root.querySelector(".lq"), la = root.querySelector(".la"), n = root.querySelector(".fn"),
    next = document.getElementById("deck-next"), go = document.getElementById("deck-go");
  let i = Math.floor(Math.random() * D.cards.length);
  go.href = D.path; go.textContent = "Study Exam " + D.n;
  const show = () => {
    const c = D.cards[i];
    q.textContent = c.q; a.textContent = c.a;
    lq.textContent = la.textContent = "Exam " + D.n + (c.l ? " · " + c.l : "");
    n.textContent = "Card " + (i + 1) + " of " + D.cards.length;
  };
  card.addEventListener("click", () => card.setAttribute("aria-pressed", card.getAttribute("aria-pressed") === "true" ? "false" : "true"));
  // "Next card" plays like a real deck: the top card slides off, tucks under the stack and settles in the back
  // card's spot, while the card behind it lifts forward with the next question.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let busy = false;
  next.addEventListener("click", async () => {
    if (busy) return;
    const inner = card.querySelector(".in"), ease = "cubic-bezier(0.16,1,0.3,1)";
    const ghost = document.createElement("div");
    ghost.className = "tuck"; ghost.setAttribute("aria-hidden", "true");
    const copy = ghost.appendChild(inner.cloneNode(true));
    if (card.getAttribute("aria-pressed") === "true") copy.style.transform = "rotateY(180deg)"; // keep showing the answer side
    inner.style.transition = "none"; card.setAttribute("aria-pressed", "false");
    i = (i + 1) % D.cards.length; show();
    void inner.offsetWidth; inner.style.transition = "";
    if (still.matches) return;
    busy = true;
    const pose = el => { const c = getComputedStyle(el); return { transform: c.transform, opacity: c.opacity }; };
    const s2 = pose(root.querySelector(".s2")), s3 = pose(root.querySelector(".s3")), out = "translate(42%,-5%) rotate(8deg)";
    root.insertBefore(ghost, card);
    // one continuous motion (no pause at the turn): out to the side above the stack, then under it to the back
    card.animate([s2, { transform: "none", opacity: 1 }], { duration: 420, delay: 60, easing: ease, fill: "backwards" });
    try {
      await ghost.animate([
        { transform: "none", opacity: 1, zIndex: 3, easing: "cubic-bezier(0.2,0.6,0.35,1)" },
        { transform: out, opacity: 1, zIndex: 3, offset: 0.4 },
        { transform: out, opacity: 1, zIndex: -1, offset: 0.401, easing: "cubic-bezier(0.45,0,0.2,1)" },
        { ...s3, zIndex: -1 },
      ], { duration: 560 }).finished;
    } finally { ghost.remove(); busy = false; }
  });
  show(); root.hidden = false;

  // Tilt toward the pointer on a spring (after animate-ui's Tilt: stiffness 300, damping 25, mass 0.5), max 4deg.
  // Mouse and pen only; flat under reduced motion or on touch.
  const area = document.getElementById("count");
  if (area && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const MAX = 4, K = 300, C = 25, M = 0.5, sp = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let raf = 0, last = 0;
    const step = t => {
      const dt = Math.min((t - (last || t)) / 1000, 1 / 30); last = t;
      for (const k of ["x", "y"]) { const v = "v" + k; sp[v] += ((K * (sp["t" + k] - sp[k]) - C * sp[v]) / M) * dt; sp[k] += sp[v] * dt; }
      root.style.transform = `perspective(900px) rotateX(${sp.x.toFixed(2)}deg) rotateY(${sp.y.toFixed(2)}deg)`;
      const moving = Math.abs(sp.vx) + Math.abs(sp.vy) > 0.01 || Math.abs(sp.tx - sp.x) + Math.abs(sp.ty - sp.y) > 0.01;
      raf = moving ? requestAnimationFrame(step) : 0;
      if (!raf) { last = 0; if (!sp.tx && !sp.ty) root.style.transform = ""; }
    };
    const kick = () => { if (!raf && !still.matches) raf = requestAnimationFrame(step); };
    area.addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      const r = root.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      sp.ty = Math.max(-1, Math.min(1, px * 2)) * MAX; sp.tx = -Math.max(-1, Math.min(1, py * 2)) * MAX; kick();
    });
    area.addEventListener("pointerleave", () => { sp.tx = sp.ty = 0; kick(); });
  }

  // The scroll hint fades out for good once the page moves
  const cue = document.querySelector(".scrollcue");
  if (cue) addEventListener("scroll", () => cue.classList.add("gone"), { once: true, passive: true });

  // Cor glances toward the deck once after load (a lean on top of its idle bob; individual transform properties so they combine)
  if (!still.matches) setTimeout(() => {
    const cor = document.querySelector("#cor-btn img");
    if (cor && cor.animate) cor.animate(
      [{ rotate: "0deg", translate: "0 0" }, { rotate: "-9deg", translate: "-3px 0", offset: 0.3 }, { rotate: "-9deg", translate: "-3px 0", offset: 0.7 }, { rotate: "0deg", translate: "0 0" }],
      { duration: 1400, easing: "cubic-bezier(.45,0,.2,1)" });
  }, 1600);
})();

// Heart monitor under the name (after the portfolio's SensorTrace): a canvas trace scrolls left, new beats enter at the
// right behind a pen-head dot, and the line jitters around the cursor. Drawn once and held still under reduced motion.
window.a403Ecg = function (canvas) {
  if (!canvas || canvas.dataset.on) return; canvas.dataset.on = "1";
  const ctx = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BEAT = 0.95, STEP = 2, SPEED = 110; // s per beat, px per sample, px per second
  const g = (p, c, w) => Math.exp(-(((p - c) / w) ** 2));
  // one P-QRS-T complex, normalised to roughly [-0.3, 1]
  const ecg = t => { const p = (t % BEAT) / BEAT;
    return 0.12 * g(p, .14, .03) - 0.12 * g(p, .25, .009) + g(p, .275, .011) - 0.28 * g(p, .3, .011) + 0.3 * g(p, .5, .05) + (Math.random() - .5) * .015; };
  let w = 0, h = 0, pts = [], t = 0, color = "";
  const dt = STEP / SPEED;
  const fill = () => { pts = []; t = 0; const n = Math.ceil(w / STEP) + 2; for (let i = 0; i < n; i++) pts.push(ecg(t += dt)); };
  const resize = () => { const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    w = r.width; h = r.height; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fill(); draw(); };
  let mx = -1e4, boost = 0, target = 0;
  const y = v => h * 0.7 - v * h * 0.62;
  function draw() {
    if (!w) return;
    color = getComputedStyle(canvas).color;
    ctx.clearRect(0, 0, w, h);
    const fade = ctx.createLinearGradient(0, 0, w, 0); // older trace fades out to the left, like a monitor
    fade.addColorStop(0, "transparent"); fade.addColorStop(0.35, color); fade.addColorStop(1, color);
    ctx.strokeStyle = fade; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = "round"; ctx.globalAlpha = 0.85;
    ctx.beginPath();
    const n = pts.length; let lx = 0, ly = 0;
    for (let i = 0; i < n; i++) {
      const x = w - (n - 1 - i) * STEP; let v = pts[i];
      if (boost > 0.01) v += boost * Math.exp(-(((x - mx) / 30) ** 2)) * (Math.random() * 2 - 1) * 0.5;
      ly = y(v); lx = x; i ? ctx.lineTo(x, ly) : ctx.moveTo(x, ly);
    }
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(lx - 2, ly, 3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  new ResizeObserver(resize).observe(canvas); resize();
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (still) return;
  const zone = canvas.closest("h1") || canvas;
  zone.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left;
    target = e.pointerType !== "touch" && mx >= 0 && mx <= r.width ? 1 : 0; });
  zone.addEventListener("pointerleave", () => { target = 0; });
  let raf = 0, last = 0, acc = 0, seen = true;
  const tick = now => {
    if (last) { acc += Math.min(0.1, (now - last) / 1000) * SPEED;
      while (acc >= STEP) { acc -= STEP; pts.shift(); pts.push(ecg(t += dt)); }
      boost += (target - boost) * 0.12; draw(); }
    last = now; raf = seen && !document.hidden ? requestAnimationFrame(tick) : 0;
  };
  const go = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(canvas);
  document.addEventListener("visibilitychange", go);
  go();
};
document.querySelectorAll(".hname .ecg").forEach(c => window.a403Ecg(c));
