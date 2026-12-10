// Study mode picker: turns the exam page's mode buttons into one dropdown ("Flashcards ▾").
// The buttons keep their ids and click handlers; only where they sit changes.
(() => {
  const seg = document.querySelector(".side .seg");
  if (!seg) return;
  const svg = d => `<svg class="mi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    "m-mcq": svg('<circle cx="6" cy="7" r="2.2"/><circle cx="6" cy="17" r="2.2"/><path d="M11 7h9M11 17h9"/>'),
    "m-mt": svg('<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6.8l10 10.4M7 17.2L17 6.8"/>'),
    "m-fb": svg('<path d="M4 7h16M4 12h5M15 12h5M4 17h9"/><path d="M10.5 12.5h3" stroke-dasharray="1.5 1.5"/>'),
    "m-id": svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M21 16l-5-5-9 8"/>'),
    "m-fc": svg('<rect x="8" y="3" width="13" height="14" rx="2.5"/><path d="M4.5 7.5V18a2.5 2.5 0 0 0 2.5 2.5h9"/>'),
  };
  const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  const wrap = document.createElement("div");
  wrap.className = "mode-menu";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mode-btn";
  btn.setAttribute("aria-haspopup", "true");
  btn.setAttribute("aria-expanded", "false");
  seg.id = "mode-list";
  btn.setAttribute("aria-controls", "mode-list");
  seg.parentNode.insertBefore(wrap, seg);
  wrap.append(btn, seg);
  // the label sits in its own span so code that renames a mode (the owner's Identification loader) keeps the icon
  seg.querySelectorAll("button").forEach(b => { const t = b.textContent.trim(); b.innerHTML = (ICON[b.id] || "") + `<span class="ml">${t}</span>`; });

  const label = () => {
    const cur = seg.querySelector('[aria-pressed="true"]') || seg.querySelector("button");
    const t = cur.textContent.trim();
    btn.innerHTML = (ICON[cur.id] || "") + `<span>${t}</span>` + CHEV;
    btn.setAttribute("aria-label", "Study mode: " + t);
  };
  const open = o => { wrap.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); };
  btn.onclick = () => {
    const o = !wrap.classList.contains("open");
    open(o);
    if (o) (seg.querySelector('[aria-pressed="true"]') || seg.querySelector("button")).focus();
  };
  seg.addEventListener("click", e => { if (e.target.closest("button")) { open(false); btn.focus(); } });
  document.addEventListener("click", e => { if (!wrap.contains(e.target)) open(false); });
  document.addEventListener("keydown", e => {
    if (!wrap.classList.contains("open")) return;
    if (e.key === "Escape") { open(false); btn.focus(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const bs = [...seg.querySelectorAll("button")].filter(b => !b.hidden);
      const i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus();
      e.preventDefault();
    }
  });
  new MutationObserver(label).observe(seg, { attributes: true, subtree: true, characterData: true, childList: true, attributeFilter: ["aria-pressed"] });
  label();

  const css = document.createElement("style");
  css.textContent = `
.mode-menu{position:relative;margin-bottom:14px}
.mode-btn{display:inline-flex;align-items:center;gap:10px;padding:11px 16px 11px 14px;border-radius:999px;border:2px solid var(--x-primary);background:var(--x-surface);color:var(--x-ink);font:700 1.05rem var(--x-font);cursor:pointer;box-shadow:var(--x-shadow-sm);transition:background-color .2s var(--x-ease),border-color .2s var(--x-ease)}
.mode-btn:hover{background:var(--x-surface-2);border-color:var(--x-primary-hover)}
.mode-btn:focus-visible{outline:3px solid var(--x-accent);outline-offset:3px}
.mode-menu .mi{width:22px;height:22px;flex:none;color:var(--x-accent)}
.mode-btn .chev{width:18px;height:18px;margin-left:4px;transition:transform .25s var(--x-ease)}
.mode-menu.open .mode-btn .chev{transform:rotate(180deg)}
.mode-menu .seg{position:absolute!important;top:calc(100% + 8px);left:0;z-index:40;display:flex!important;flex-direction:column;gap:2px;min-width:250px;padding:6px!important;background:var(--x-surface)!important;border:1px solid var(--x-line)!important;border-radius:16px!important;box-shadow:var(--x-shadow-lift,0 14px 34px rgba(60,45,20,.18));opacity:0;visibility:hidden;transform:translateY(-6px) scale(.98);transform-origin:top left;transition:opacity .18s var(--x-ease),transform .18s var(--x-ease),visibility 0s .18s}
.mode-menu.open .seg{opacity:1;visibility:visible;transform:translateZ(200px);transition:opacity .18s var(--x-ease),transform .18s var(--x-ease)}
.mode-menu .seg button{display:flex!important;align-items:center;gap:12px;text-align:left;padding:11px 14px!important;border-radius:10px!important;font:600 1rem var(--x-font)!important;color:var(--x-ink)!important;background:transparent!important}
.mode-menu .seg button[hidden]{display:none!important}
.mode-menu .seg button:hover,.mode-menu .seg button:focus-visible{background:var(--x-surface-2)!important;outline:none}
.mode-menu .seg button[aria-pressed="true"]{background:var(--x-surface-2)!important;color:var(--x-accent)!important}
/* phones: the sidebar sits above the page, so the open menu covers the flashcard; translateZ keeps Safari from drawing the card's 3D flip over it */
@media (max-width:899px){.side{position:relative;z-index:6}}
@media (prefers-reduced-motion:reduce){.mode-menu .seg,.mode-btn .chev{transition:none}}`;
  document.head.append(css);
})();
