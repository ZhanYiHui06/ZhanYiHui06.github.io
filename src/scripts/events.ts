// Event photo wall. Hover (after a short intent delay) or tap a thumbnail and it
// grows from its corner to a --grow × --grow block; the other thumbnails reflow
// around it. All movement is FLIP: measure, change the grid, measure again, then
// animate each tile from where it was. Tiles are square and stay square, so the
// scale never distorts a photo.
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const DUR = 560;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

for (const wall of document.querySelectorAll<HTMLElement>("[data-events-wall]")) {
  const tiles = [...wall.querySelectorAll<HTMLElement>(".ev")];
  let open: HTMLElement | null = null;
  let timer = 0;
  let settledAt = 0;
  let lastX = 0, lastY = 0, flipX = 0, flipY = 0;

  const vars = () => {
    const cs = getComputedStyle(wall);
    return { cols: parseInt(cs.getPropertyValue("--cols")) || 10, grow: parseInt(cs.getPropertyValue("--grow")) || 3, gap: parseFloat(cs.columnGap) || 0 };
  };
  const sizeCells = () => {
    const { cols, gap } = vars();
    wall.style.setProperty("--cell", `${(wall.clientWidth - gap * (cols - 1)) / cols}px`);
  };
  sizeCells();
  new ResizeObserver(sizeCells).observe(wall);

  const flip = (change: () => void) => {
    const first = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
    for (const t of tiles) for (const a of t.getAnimations()) a.cancel();
    change();
    if (reduce.matches) return;
    for (const t of tiles) {
      const f = first.get(t)!, l = t.getBoundingClientRect();
      const dx = f.left - l.left, dy = f.top - l.top, s = f.width / l.width;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(s - 1) < 0.01) continue;
      t.animate(
        [{ transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transformOrigin: "0 0", transform: "none" }],
        { duration: DUR, easing: EASE },
      );
    }
    settledAt = performance.now() + DUR;
    flipX = lastX; flipY = lastY;
  };

  const collapse = () => {
    if (!open) return;
    const t = open;
    open = null;
    flip(() => { t.classList.remove("is-open"); t.style.gridColumn = t.style.gridRow = ""; });
  };

  const expand = (t: HTMLElement) => {
    if (open === t) return;
    flip(() => {
      if (open) { open.classList.remove("is-open"); open.style.gridColumn = open.style.gridRow = ""; }
      // where the thumbnail sits right now (after undoing any previous expansion)
      const { cols, grow, gap } = vars();
      const W = wall.getBoundingClientRect(), r = t.getBoundingClientRect();
      const cell = (W.width - gap * (cols - 1)) / cols;
      const col = Math.round((r.left - W.left) / (cell + gap));
      const row = Math.round((r.top - W.top) / (cell + gap));
      // grow right/down from this cell; near the right edge grow left instead,
      // so the original cell (under the cursor) is always inside the block
      const c = Math.max(0, Math.min(col, cols - grow));
      t.style.gridColumn = `${c + 1} / span ${grow}`;
      t.style.gridRow = `${row + 1} / span ${grow}`;
      t.classList.add("is-open");
      open = t;
    });
  };

  const hover = matchMedia("(hover: hover) and (pointer: fine)");
  wall.addEventListener("pointermove", (e) => { lastX = e.clientX; lastY = e.clientY; });
  for (const t of tiles) {
    t.addEventListener("pointerenter", (e) => {
      if (!hover.matches || e.pointerType !== "mouse") return;
      // tiles sliding under a still cursor must not count as a hover
      if (performance.now() < settledAt && Math.hypot(e.clientX - flipX, e.clientY - flipY) < 6) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => expand(t), 120);
    });
    t.addEventListener("pointerleave", () => clearTimeout(timer));
    t.addEventListener("click", () => (open === t ? collapse() : expand(t)));
  }
  wall.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(timer);
    timer = window.setTimeout(collapse, 160);
  });
  wall.addEventListener("pointerenter", () => clearTimeout(timer));
  document.addEventListener("click", (e) => { if (!wall.contains(e.target as Node)) collapse(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") collapse(); });
}
