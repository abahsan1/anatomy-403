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
