// Light / dark mode. Loaded in <head> without defer so the saved choice applies before the page paints.
// The button goes next to "All exams" on exam pages and next to Sign in on the homepage.
(() => {
  const KEY = "a403-theme", root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  root.dataset.theme = saved === "dark" ? "dark" : "light";

  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';

  function place() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-btn";
    const paint = () => {
      const dark = root.dataset.theme === "dark";
      btn.innerHTML = dark ? SUN : MOON;
      btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      btn.title = btn.getAttribute("aria-label");
    };
    btn.onclick = () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.classList.add("theme-anim");
      root.dataset.theme = next;
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paint();
      setTimeout(() => root.classList.remove("theme-anim"), 400);
    };
    paint();
    const back = document.querySelector(".side .xback"), acct = document.getElementById("acct");
    if (back) back.after(btn);
    else if (acct) acct.before(btn);
    else { btn.style.cssText = "position:fixed;top:14px;right:14px;z-index:50"; document.body.append(btn); }
  }
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", place, { once: true }) : place();
})();
