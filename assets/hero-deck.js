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
    ghost.className = "ghost"; ghost.setAttribute("aria-hidden", "true");
    const copy = ghost.appendChild(inner.cloneNode(true));
    if (card.getAttribute("aria-pressed") === "true") copy.style.transform = "rotateY(180deg)"; // keep showing the answer side
    inner.style.transition = "none"; card.setAttribute("aria-pressed", "false");
    i = (i + 1) % D.cards.length; show();
    void inner.offsetWidth; inner.style.transition = "";
    if (still.matches) return;
    busy = true;
    const pose = el => { const c = getComputedStyle(el); return { transform: c.transform, opacity: c.opacity }; };
    const s2 = pose(root.querySelector(".s2")), s3 = pose(root.querySelector(".s3")), out = "translate(62%,-8%) rotate(12deg)";
    root.insertBefore(ghost, card);
    card.animate([s2, { transform: "none", opacity: 1 }], { duration: 650, delay: 140, easing: ease, fill: "backwards" });
    try {
      await ghost.animate([{ transform: "none" }, { transform: out }], { duration: 340, easing: "cubic-bezier(0.4,0,0.2,1)", fill: "forwards" }).finished;
      ghost.style.zIndex = "-1";
      await ghost.animate([{ transform: out, opacity: 1 }, s3], { duration: 520, easing: ease, fill: "forwards" }).finished;
    } finally { ghost.remove(); busy = false; }
  });
  show(); root.hidden = false;
})();
