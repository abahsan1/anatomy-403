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
  if (getComputedStyle(wordEl).display !== "none")
    logo.insertAdjacentHTML("beforeend", `<span class="il-w"><span class="il-out">${word}</span><span class="il-fill">${word}</span></span>`);
  const bg = document.createElement("div");
  bg.className = "il-bg";
  ov.append(bg, logo);
  document.body.append(ov);
  ov.addEventListener("pointerdown", finish);
  addEventListener("keydown", finish, true);

  const go = (el, kf, o) => { const a = el.animate(kf, { fill: "both", ...o }); anims.push(a); return a; };
  const ease = "cubic-bezier(.65,0,.35,1)";
  // centred at 3x; transform-origin 0 0 so the flight lands exactly on the header logo's box
  const S = 3, w = logo.offsetWidth, h = logo.offsetHeight;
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
  if (logo.querySelector(".il-w")) {
    go(logo.querySelector(".il-out"), [{ opacity: 0, transform: "translateY(.25em)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 200, easing: "cubic-bezier(.16,1,.3,1)" });
    go(logo.querySelector(".il-fill"), [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 1000 });
  }
  // 3. fly into the header while the page fades in behind
  setTimeout(() => {
    if (done) return;
    const b = brand.getBoundingClientRect();
    root.classList.add("intro-fly");
    root.classList.remove("intro");
    go(svg, [{ strokeWidth: thin }, { strokeWidth: thick }], { duration: 800, easing: ease });
    go(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: "ease-out" });
    go(logo, [{ transform: from }, { transform: `translate(${b.left}px,${b.top}px) scale(1)` }], { duration: 800, easing: ease })
      .finished.then(finish, finish);
  }, 1500);
})();
