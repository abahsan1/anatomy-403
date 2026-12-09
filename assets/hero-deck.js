// Home hero: a stack of flashcards from the current exam (window.A403_DECK, written by src/build-exams.mjs).
// Tap or press the card to flip it to the answer; "Next card" deals another. Starts on a random card.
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
  next.addEventListener("click", () => {
    const flipped = card.getAttribute("aria-pressed") === "true";
    card.setAttribute("aria-pressed", "false");
    root.classList.add("dealing");
    setTimeout(() => { i = (i + 1) % D.cards.length; show(); root.classList.remove("dealing"); }, flipped ? 350 : 200);
  });
  show(); root.hidden = false;
})();
