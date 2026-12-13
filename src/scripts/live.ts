// Touch screens can't hover, so the hover motion on works cards and paper cards
// would never be seen. Here a card turns .is-live while most of it is on screen
// (the CSS mirrors every :hover rule for .is-live under (hover: none)); a tap on
// a paper's pile toggles it by hand.
if (matchMedia("(hover: none)").matches) {
  const cards = document.querySelectorAll<HTMLElement>(".work, .paper");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (el.dataset.pinned) continue;
        el.classList.toggle("is-live", e.intersectionRatio >= 0.6);
      }
    },
    { threshold: [0, 0.6, 1] },
  );
  cards.forEach((c) => io.observe(c));
  for (const pile of document.querySelectorAll<HTMLElement>(".paper-pages")) {
    pile.addEventListener("click", () => {
      const card = pile.closest<HTMLElement>(".paper")!;
      card.dataset.pinned = "1";
      card.classList.toggle("is-live");
    });
  }
}
