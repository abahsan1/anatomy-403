// Light / dark mode. Loaded in <head> without defer so the saved choice applies before the page paints.
// The button goes next to "All exams" on exam pages and next to Sign in on the homepage.
// Switching wipes the new theme across the page in a circle that grows from the button (View Transitions),
// and the icon spins over; browsers without View Transitions, and reduced motion, switch instantly.
(() => {
  const KEY = "a403-theme", root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  root.dataset.theme = saved === "dark" ? "dark" : "light";

  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const SUN = ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>');
  const MOON = ic('<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z"/>');
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function place() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-btn";
    const paint = spin => {
      const dark = root.dataset.theme === "dark";
      btn.innerHTML = `<span class="ti">${dark ? MOON : SUN}</span>`;
      btn.setAttribute("aria-label", dark ? "Dark mode on. Switch to light mode" : "Light mode on. Switch to dark mode");
      btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
      if (spin && !still()) btn.firstChild.animate(
        [{ transform: "rotate(-90deg) scale(.4)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" });
    };
    const apply = next => {
      root.dataset.theme = next;
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paint(true);
    };
    btn.onclick = () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      if (!document.startViewTransition || still()) return apply(next);
      const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(() => apply(next)).ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 600, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" });
      });
    };
    paint(false);
    const back = document.querySelector(".side .xback"), acct = document.getElementById("acct");
    if (back) back.after(btn);
    else if (acct) acct.before(btn);
    else { btn.style.cssText = "position:fixed;top:14px;right:14px;z-index:50"; document.body.append(btn); }
  }
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", place, { once: true }) : place();
})();
