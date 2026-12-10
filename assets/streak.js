// Answer streak, shown to everyone: the quiz pages announce every first-try answer (a403-answer). Three right in a row
// puts a small chip in the question card's meta row, the count with a two-frame pixel fire; each right answer bumps it
// and a miss puts it out. Kept for the browser tab (sessionStorage), so it survives moving between lectures.
(function () {
  const KEY = "a403-streak", LIT = 3;
  const FIRE = '<svg class="sk-fire" viewBox="0 0 9 11" aria-hidden="true" shape-rendering="crispEdges"><g class="fa"><rect x="4" y="0" width="1" height="1" fill="#F08A5D"/><rect x="3" y="1" width="1" height="1" fill="#F08A5D"/><rect x="4" y="1" width="1" height="1" fill="#F08A5D"/><rect x="3" y="2" width="1" height="1" fill="#F08A5D"/><rect x="4" y="2" width="1" height="1" fill="#F08A5D"/><rect x="5" y="2" width="1" height="1" fill="#F08A5D"/><rect x="7" y="2" width="1" height="1" fill="#F08A5D"/><rect x="2" y="3" width="1" height="1" fill="#F08A5D"/><rect x="3" y="3" width="1" height="1" fill="#F08A5D"/><rect x="4" y="3" width="1" height="1" fill="#F08A5D"/><rect x="5" y="3" width="1" height="1" fill="#F08A5D"/><rect x="7" y="3" width="1" height="1" fill="#F08A5D"/><rect x="1" y="4" width="1" height="1" fill="#F08A5D"/><rect x="2" y="4" width="1" height="1" fill="#F08A5D"/><rect x="3" y="4" width="1" height="1" fill="#F08A5D"/><rect x="4" y="4" width="1" height="1" fill="#FFC861"/><rect x="5" y="4" width="1" height="1" fill="#F08A5D"/><rect x="6" y="4" width="1" height="1" fill="#F08A5D"/><rect x="7" y="4" width="1" height="1" fill="#F08A5D"/><rect x="1" y="5" width="1" height="1" fill="#F08A5D"/><rect x="2" y="5" width="1" height="1" fill="#F08A5D"/><rect x="3" y="5" width="1" height="1" fill="#FFC861"/><rect x="4" y="5" width="1" height="1" fill="#FFC861"/><rect x="5" y="5" width="1" height="1" fill="#FFC861"/><rect x="6" y="5" width="1" height="1" fill="#F08A5D"/><rect x="7" y="5" width="1" height="1" fill="#F08A5D"/><rect x="0" y="6" width="1" height="1" fill="#F08A5D"/><rect x="1" y="6" width="1" height="1" fill="#F08A5D"/><rect x="2" y="6" width="1" height="1" fill="#FFC861"/><rect x="3" y="6" width="1" height="1" fill="#FFC861"/><rect x="4" y="6" width="1" height="1" fill="#FFC861"/><rect x="5" y="6" width="1" height="1" fill="#FFC861"/><rect x="6" y="6" width="1" height="1" fill="#FFC861"/><rect x="7" y="6" width="1" height="1" fill="#F08A5D"/><rect x="8" y="6" width="1" height="1" fill="#F08A5D"/><rect x="0" y="7" width="1" height="1" fill="#F08A5D"/><rect x="1" y="7" width="1" height="1" fill="#F08A5D"/><rect x="2" y="7" width="1" height="1" fill="#FFC861"/><rect x="3" y="7" width="1" height="1" fill="#FFC861"/><rect x="4" y="7" width="1" height="1" fill="#FFF4D6"/><rect x="5" y="7" width="1" height="1" fill="#FFC861"/><rect x="6" y="7" width="1" height="1" fill="#FFC861"/><rect x="7" y="7" width="1" height="1" fill="#F08A5D"/><rect x="8" y="7" width="1" height="1" fill="#F08A5D"/><rect x="0" y="8" width="1" height="1" fill="#F08A5D"/><rect x="1" y="8" width="1" height="1" fill="#F08A5D"/><rect x="2" y="8" width="1" height="1" fill="#FFC861"/><rect x="3" y="8" width="1" height="1" fill="#FFC861"/><rect x="4" y="8" width="1" height="1" fill="#FFF4D6"/><rect x="5" y="8" width="1" height="1" fill="#FFF4D6"/><rect x="6" y="8" width="1" height="1" fill="#FFC861"/><rect x="7" y="8" width="1" height="1" fill="#F08A5D"/><rect x="8" y="8" width="1" height="1" fill="#F08A5D"/><rect x="1" y="9" width="1" height="1" fill="#F08A5D"/><rect x="2" y="9" width="1" height="1" fill="#FFC861"/><rect x="3" y="9" width="1" height="1" fill="#FFC861"/><rect x="4" y="9" width="1" height="1" fill="#FFF4D6"/><rect x="5" y="9" width="1" height="1" fill="#FFF4D6"/><rect x="6" y="9" width="1" height="1" fill="#FFC861"/><rect x="7" y="9" width="1" height="1" fill="#F08A5D"/><rect x="2" y="10" width="1" height="1" fill="#F08A5D"/><rect x="3" y="10" width="1" height="1" fill="#F08A5D"/><rect x="4" y="10" width="1" height="1" fill="#F08A5D"/><rect x="5" y="10" width="1" height="1" fill="#F08A5D"/><rect x="6" y="10" width="1" height="1" fill="#F08A5D"/></g><g class="fb"><rect x="4" y="0" width="1" height="1" fill="#F08A5D"/><rect x="4" y="1" width="1" height="1" fill="#F08A5D"/><rect x="5" y="1" width="1" height="1" fill="#F08A5D"/><rect x="1" y="2" width="1" height="1" fill="#F08A5D"/><rect x="3" y="2" width="1" height="1" fill="#F08A5D"/><rect x="4" y="2" width="1" height="1" fill="#F08A5D"/><rect x="5" y="2" width="1" height="1" fill="#F08A5D"/><rect x="1" y="3" width="1" height="1" fill="#F08A5D"/><rect x="3" y="3" width="1" height="1" fill="#F08A5D"/><rect x="4" y="3" width="1" height="1" fill="#F08A5D"/><rect x="5" y="3" width="1" height="1" fill="#F08A5D"/><rect x="6" y="3" width="1" height="1" fill="#F08A5D"/><rect x="1" y="4" width="1" height="1" fill="#F08A5D"/><rect x="2" y="4" width="1" height="1" fill="#F08A5D"/><rect x="3" y="4" width="1" height="1" fill="#F08A5D"/><rect x="4" y="4" width="1" height="1" fill="#FFC861"/><rect x="5" y="4" width="1" height="1" fill="#F08A5D"/><rect x="6" y="4" width="1" height="1" fill="#F08A5D"/><rect x="7" y="4" width="1" height="1" fill="#F08A5D"/><rect x="1" y="5" width="1" height="1" fill="#F08A5D"/><rect x="2" y="5" width="1" height="1" fill="#F08A5D"/><rect x="3" y="5" width="1" height="1" fill="#FFC861"/><rect x="4" y="5" width="1" height="1" fill="#FFC861"/><rect x="5" y="5" width="1" height="1" fill="#FFC861"/><rect x="6" y="5" width="1" height="1" fill="#F08A5D"/><rect x="7" y="5" width="1" height="1" fill="#F08A5D"/><rect x="0" y="6" width="1" height="1" fill="#F08A5D"/><rect x="1" y="6" width="1" height="1" fill="#F08A5D"/><rect x="2" y="6" width="1" height="1" fill="#FFC861"/><rect x="3" y="6" width="1" height="1" fill="#FFC861"/><rect x="4" y="6" width="1" height="1" fill="#FFC861"/><rect x="5" y="6" width="1" height="1" fill="#FFC861"/><rect x="6" y="6" width="1" height="1" fill="#FFC861"/><rect x="7" y="6" width="1" height="1" fill="#F08A5D"/><rect x="8" y="6" width="1" height="1" fill="#F08A5D"/><rect x="0" y="7" width="1" height="1" fill="#F08A5D"/><rect x="1" y="7" width="1" height="1" fill="#F08A5D"/><rect x="2" y="7" width="1" height="1" fill="#FFC861"/><rect x="3" y="7" width="1" height="1" fill="#FFC861"/><rect x="4" y="7" width="1" height="1" fill="#FFF4D6"/><rect x="5" y="7" width="1" height="1" fill="#FFC861"/><rect x="6" y="7" width="1" height="1" fill="#FFC861"/><rect x="7" y="7" width="1" height="1" fill="#F08A5D"/><rect x="8" y="7" width="1" height="1" fill="#F08A5D"/><rect x="0" y="8" width="1" height="1" fill="#F08A5D"/><rect x="1" y="8" width="1" height="1" fill="#F08A5D"/><rect x="2" y="8" width="1" height="1" fill="#FFC861"/><rect x="3" y="8" width="1" height="1" fill="#FFF4D6"/><rect x="4" y="8" width="1" height="1" fill="#FFF4D6"/><rect x="5" y="8" width="1" height="1" fill="#FFC861"/><rect x="6" y="8" width="1" height="1" fill="#FFC861"/><rect x="7" y="8" width="1" height="1" fill="#F08A5D"/><rect x="8" y="8" width="1" height="1" fill="#F08A5D"/><rect x="1" y="9" width="1" height="1" fill="#F08A5D"/><rect x="2" y="9" width="1" height="1" fill="#FFC861"/><rect x="3" y="9" width="1" height="1" fill="#FFF4D6"/><rect x="4" y="9" width="1" height="1" fill="#FFF4D6"/><rect x="5" y="9" width="1" height="1" fill="#FFC861"/><rect x="6" y="9" width="1" height="1" fill="#FFC861"/><rect x="7" y="9" width="1" height="1" fill="#F08A5D"/><rect x="2" y="10" width="1" height="1" fill="#F08A5D"/><rect x="3" y="10" width="1" height="1" fill="#F08A5D"/><rect x="4" y="10" width="1" height="1" fill="#F08A5D"/><rect x="5" y="10" width="1" height="1" fill="#F08A5D"/><rect x="6" y="10" width="1" height="1" fill="#F08A5D"/></g></svg>';
  const css = document.createElement("style");
  css.textContent = `
.sk{display:inline-flex;align-items:center;gap:3px;margin-right:10px;padding:1px 8px 1px 4px;border-radius:999px;background:var(--x-primary);color:var(--x-on-primary);font-weight:800;line-height:1.5;vertical-align:middle;transform-origin:50% 60%}
.sk[hidden]{display:none}
#view .meta .sk b{color:inherit}
.sk-fire{width:13px;height:16px;margin-top:-4px;flex:none}
.sk-fire .fb{opacity:0}
.sk-fire .fa{animation:sk-fa .36s steps(1,end) infinite}.sk-fire .fb{animation:sk-fb .36s steps(1,end) infinite}
@keyframes sk-fa{50%{opacity:0}}@keyframes sk-fb{50%{opacity:1}}
.sk-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (prefers-reduced-motion: reduce){.sk-fire .fa,.sk-fire .fb{animation:none}}`;
  document.head.appendChild(css);
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sr = document.createElement("span");
  sr.className = "sk-sr"; sr.setAttribute("role", "status");
  document.body.appendChild(sr);
  let n = +(sessionStorage.getItem(KEY) || 0), out = null;

  // The chip lives in the right-hand side of #view's .meta row; the views rebuild that row on every question,
  // so place() runs after each render and puts the chip back.
  function place() {
    const slot = document.querySelector("#view .meta > :last-child");
    if (!slot) return null;
    let chip = slot.querySelector(".sk");
    if (!chip) {
      chip = document.createElement("span");
      chip.className = "sk"; chip.setAttribute("aria-hidden", "true");
      chip.innerHTML = FIRE + "<b></b>"; chip.hidden = true;
      slot.prepend(chip);
    }
    if (!out) { // write only on change: this runs from a MutationObserver, and a write would re-trigger it
      const b = chip.querySelector("b"), hide = n < LIT;
      if (chip.hidden !== hide) chip.hidden = hide;
      if (b.textContent !== String(n)) b.textContent = n;
    }
    return chip;
  }
  const view = document.getElementById("view");
  if (view) new MutationObserver(place).observe(view, { childList: true, subtree: true });

  window.addEventListener("a403-answer", e => {
    const was = n;
    n = e.detail && e.detail.ok ? n + 1 : 0;
    try { sessionStorage.setItem(KEY, String(n)); } catch (err) {}
    if (out) { out.cancel(); out = null; }
    const chip = place();
    if (n >= LIT && was < LIT) sr.textContent = n + " right in a row";
    else if (!n && was >= LIT) sr.textContent = "Streak ended";
    if (!chip) return;
    if (n >= LIT && !still()) chip.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
    if (!n && was >= LIT) { // put the fire out: shrink and fade, then hide
      chip.hidden = false; chip.querySelector("b").textContent = was;
      if (still()) { chip.hidden = true; return; }
      out = chip.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.4)", opacity: 0 }], { duration: 250, easing: "ease-in" });
      out.onfinish = () => { out = null; place(); };
    }
  });
  place();
})();
