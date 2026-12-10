// Homepage intro, once per browser session (after animate-ui.com's): the heart-ECG mark and "Anatomy 403" draw on as
// outlines in the centre, fill in, then fly into the header's logo while the page fades in behind. The <head> guard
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
  // phones show only the icon in the header, so draw only what will land
  // The wordmark is redrawn as SVG text laid over the header's own two lines, so its letter outlines can be traced.
  let words = [];
  if (getComputedStyle(wordEl).display !== "none") {
    const box = wordEl.getBoundingClientRect(), cs = getComputedStyle(wordEl), NS = "http://www.w3.org/2000/svg";
    const ws = document.createElementNS(NS, "svg");
    ws.setAttribute("class", "il-w"); ws.setAttribute("width", box.width); ws.setAttribute("height", box.height);
    ws.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`); ws.setAttribute("overflow", "visible");
    for (const node of [...wordEl.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim())) {
      const r = document.createRange(); r.selectNodeContents(node); const lb = r.getBoundingClientRect();
      const t = document.createElementNS(NS, "text");
      t.textContent = node.textContent.trim();
      t.setAttribute("x", lb.left - box.left); t.setAttribute("y", lb.top - box.top);
      t.setAttribute("dominant-baseline", "text-before-edge");
      t.setAttribute("style", `font:${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily};letter-spacing:${cs.letterSpacing}`);
      const lw = lb.width, lh = lb.height, y0 = lb.top - box.top, k = words.length, soft = lh * 1.6, P = 8, W = lw + soft + 2 * P, tx = lb.left - box.left;
      ws.insertAdjacentHTML("afterbegin", `<defs><linearGradient id="il-g${k}" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="${(1 - soft / W).toFixed(3)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="il-m${k}" maskUnits="userSpaceOnUse"><rect class="il-pen" x="${tx + P - W}" y="${y0 - lh}" width="${W}" height="${lh * 3}" fill="url(#il-g${k})"/></mask></defs>`);
      // the font builds letters from overlapping pieces, so a stroke would draw the crossings inside them; instead the
      // outline is the filled glyph grown by a hair minus the glyph itself (#il-o), which leaves only the silhouette
      const g = document.createElementNS(NS, "g"), o = t.cloneNode(true);
      g.setAttribute("mask", `url(#il-m${k})`);
      o.setAttribute("class", "il-o"); o.setAttribute("filter", "url(#il-o)");
      g.append(o, t); ws.append(g);
      words.push({ t, o, pen: ws.querySelector(`#il-m${k} .il-pen`), d: lw + soft });  // the pen ends P past both sides, so the outline's left edge is never clipped
    }
    ws.insertAdjacentHTML("afterbegin", `<defs><filter id="il-o" x="-5%" y="-20%" width="110%" height="140%"><feMorphology in="SourceGraphic" operator="dilate" radius=".45" result="d"/><feComposite in="d" in2="SourceAlpha" operator="out"/></filter></defs>`);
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
  const w = logo.offsetWidth + (wsv ? wsv.getBoundingClientRect().width * 0.6 / 1.6 : 0), h = logo.offsetHeight, S = Math.min(5.5, innerWidth * 0.82 / w);
  const from = `translate(${(innerWidth - w * S) / 2}px,${(innerHeight - h * S) / 2}px) scale(${S})`;
  logo.style.transform = from;

  // 1. draw: the ring, then the ECG trace through it
  const [ring, trace] = svg.querySelectorAll("circle,path");
  for (const p of [ring, trace]) { p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1"; }
  const thick = svg.getAttribute("stroke-width"), thin = "1.9";
  svg.setAttribute("stroke-width", thin);
  go(ring, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 850, easing: "cubic-bezier(.4,0,.2,1)" });
  go(trace, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 800, delay: 380, easing: "cubic-bezier(.4,0,.2,1)" });
  // 2. the wordmark rises in as an outline, then fills
  // trace each line's letter outlines (the dash runs around every glyph), then fill them in
  // write each line left to right as an outline: "Anatomy", then "403"
  words.forEach(({ pen, d }, i) => {
    go(pen, [{ transform: "translateX(0)" }, { transform: `translateX(${d}px)` }], { duration: i ? 520 : 900, delay: i ? 1050 : 250, easing: "cubic-bezier(.4,.1,.3,1)" });
  });
  // 3. fly into the header while the page fades in behind
  setTimeout(() => {
    if (done) return;
    const b = brand.getBoundingClientRect();
    root.classList.add("intro-fly");
    root.classList.remove("intro");
    go(svg, [{ strokeWidth: thin }, { strokeWidth: thick }], { duration: 800, easing: ease });
    if (wsv) go(wsv, [{ transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 800, easing: ease });
    words.forEach(({ t, o }) => {
      go(t, [{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 500, delay: 150, easing: "ease-out" });
      go(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 250, easing: "ease-out" });
    });
    go(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: "ease-out" });
    go(logo, [{ transform: from }, { transform: `translate(${b.left}px,${b.top}px) scale(1)` }], { duration: 800, easing: ease })
      .finished.then(() => {
        // hand over by crossfade: the copy fades out on top of the real header logo as it fades in
        if (done) return;
        go(brand, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
        go(logo, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-in" }).finished.then(finish, finish);
      }, finish);
  }, 1750);
})();
