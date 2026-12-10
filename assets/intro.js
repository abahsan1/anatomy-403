// Homepage intro, once per browser session (after animate-ui.com's): the heart-ECG mark draws on and "Anatomy 403" spins
// in like slot-machine reels in the centre, then fly into the header's logo while the page fades in behind. The <head> guard
// adds html.intro only when this should run (first visit this session, motion allowed) and removes it after 3.6 s
// whatever happens, so the page can never get stuck behind the overlay.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("intro")) return;
  try { sessionStorage.setItem("a403-intro", "1"); } catch (e) {}
  const brand = document.querySelector(".nav .brand");
  let ov = null, anims = [], done = false;
  function finish() {
    if (done) return; done = true;
    anims.forEach(a => a.cancel());
    root.classList.remove("intro", "intro-fly");
    if (ov) ov.remove();
    removeEventListener("keydown", finish, true);
  }
  if (!brand) return finish();

  ov = document.createElement("div");
  ov.id = "intro"; ov.setAttribute("aria-hidden", "true");
  const logo = document.createElement("div");
  logo.className = "brand intro-logo";
  const svg = brand.querySelector("svg").cloneNode(true);
  const wordEl = brand.querySelector("span"), word = wordEl.innerHTML;
  logo.append(svg);
  // phones show only the icon in the header, so only animate what will land.
  // The wordmark is the header's own text, one slot-machine reel per character: each reel rolls through random
  // characters (blurred while it moves) and clunks onto the real one, left to right.
  const reels = [];
  if (getComputedStyle(wordEl).display !== "none") {
    const ws = document.createElement("span");
    ws.className = "il-w";
    const pool = c => /\d/.test(c) ? "0123456789" : c === c.toUpperCase() ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "abcdefghijklmnopqrstuvwxyz";
    for (const node of wordEl.childNodes) {
      if (node.nodeType !== 3) { ws.append(node.cloneNode()); continue; }
      for (const c of node.textContent.trim()) {
        const slot = document.createElement("span"), fin = document.createElement("span"), reel = document.createElement("span");
        slot.className = "slot"; fin.className = "fin"; reel.className = "reel";
        fin.textContent = c;
        const n = 7 + reels.length, chars = [c];
        for (let k = 0; k < n; k++) { const p = pool(c); chars.push(p[Math.random() * p.length | 0]); }
        for (const ch of chars) { const r = document.createElement("span"); r.textContent = ch; reel.append(r); }
        slot.append(fin, reel); ws.append(slot); reels.push({ reel, n });
      }
    }
    ws.style.transformOrigin = "0 50%"; ws.style.transform = "scale(1.6)";
    logo.append(ws);
  }
  const bg = document.createElement("div");
  bg.className = "il-bg";
  ov.append(bg, logo);
  document.body.append(ov);
  ov.addEventListener("pointerdown", finish);
  addEventListener("keydown", finish, true);

  const go = (el, kf, o) => { const a = el.animate(kf, { fill: "both", ...o }); anims.push(a); return a; };
  const ease = "cubic-bezier(.65,0,.35,1)";
  // centred at 3x; transform-origin 0 0 so the flight lands exactly on the header logo's box
  // the words draw at 1.6x by transform alone (no layout change mid-flight), so add their overflow when centring
  const wsv = logo.querySelector(".il-w");
  const w = logo.offsetWidth + (wsv ? wsv.offsetWidth * 0.6 : 0), h = logo.offsetHeight, S = Math.min(5.5, innerWidth * 0.82 / w);
  const from = `translate(${(innerWidth - w * S) / 2}px,${(innerHeight - h * S) / 2}px) scale(${S})`;
  logo.style.transform = from;

  // 1. draw: the ring, then the ECG trace through it
  const [ring, trace] = svg.querySelectorAll("circle,path");
  for (const p of [ring, trace]) { p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1"; }
  const thick = svg.getAttribute("stroke-width"), thin = "1.9";
  svg.setAttribute("stroke-width", thin);
  go(ring, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 650, easing: "cubic-bezier(.4,0,.2,1)" });
  go(trace, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 560, delay: 260, easing: "cubic-bezier(.4,0,.2,1)" });
  // 2. spin the reels: all start together, each lands a beat after the one before, with a small overshoot
  reels.forEach(({ reel, n }, i) => {
    go(reel, [
      { transform: `translateY(-${n * 1.6}em)`, filter: "blur(3px)", opacity: .5 },
      { filter: "blur(2px)", opacity: 1, offset: .55 },
      { transform: "translateY(0)", filter: "blur(0)" }
    ], { duration: 620 + i * 45, delay: 120, easing: "cubic-bezier(.25,1.25,.45,1)" });
  });
  // 3. fly into the header while the page fades in behind
  setTimeout(() => {
    if (done) return;
    const b = brand.getBoundingClientRect();
    root.classList.add("intro-fly");
    root.classList.remove("intro");
    go(svg, [{ strokeWidth: thin }, { strokeWidth: thick }], { duration: 700, easing: ease });
    if (wsv) go(wsv, [{ transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 700, easing: ease });
    go(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: "ease-out" });
    go(logo, [{ transform: from }, { transform: `translate(${b.left}px,${b.top}px) scale(1)` }], { duration: 700, easing: ease })
      .finished.then(() => {
        // hand over by crossfade: the copy fades out on top of the real header logo as it fades in
        if (done) return;
        go(brand, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
        go(logo, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-in" }).finished.then(finish, finish);
      }, finish);
  }, 1350);
})();
