// Event photo wall. Hover (after a short intent delay) or tap a thumbnail and it
// grows from its corner to a block of about --grow cells, shown at the photo's own
// aspect ratio; the other thumbnails reflow around it. All movement is FLIP:
// measure, change the grid, measure again, then animate from where things were.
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

  const btnOf = (t: HTMLElement) => t.querySelector<HTMLElement>(".ev-btn")!;
  const ratio = (t: HTMLElement) => {
    const img = t.querySelector("img");
    return img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 4 / 3;
  };
  // the open photo keeps its own aspect ratio: fit it inside its grid block
  const fit = (t: HTMLElement) => {
    const W = t.clientWidth, H = t.clientHeight, ar = ratio(t);
    // photos are cropped to the block's shape (4:3), so a near match just fills it;
    // anything far off is letterboxed rather than cropped
    if (Math.abs(W / H / ar - 1) < 0.04) return unfit(t);
    const w = W / H > ar ? H * ar : W, h = w / ar;
    Object.assign(btnOf(t).style, { left: `${(W - w) / 2}px`, top: `${(H - h) / 2}px`, width: `${w}px`, height: `${h}px` });
  };
  const unfit = (t: HTMLElement) => {
    const st = btnOf(t).style;
    st.left = st.top = st.width = st.height = "";
  };

  // FLIP: tiles that only move get a translate; the tile whose size changes
  // animates its photo frame's box instead, so the photo never stretches
  const flip = (change: () => void) => {
    const firstTile = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
    const firstBtn = new Map(tiles.map((t) => [t, btnOf(t).getBoundingClientRect()]));
    for (const t of tiles) {
      for (const a of t.getAnimations()) a.cancel();
      for (const a of btnOf(t).getAnimations()) a.cancel();
    }
    change();
    if (reduce.matches) return;
    for (const t of tiles) {
      const f = firstTile.get(t)!, l = t.getBoundingClientRect();
      const resized = Math.abs(f.width - l.width) > 0.5 || Math.abs(f.height - l.height) > 0.5;
      if (resized) {
        const fb = firstBtn.get(t)!, btn = btnOf(t), cs = getComputedStyle(btn);
        btn.animate(
          [
            { left: `${fb.left - l.left}px`, top: `${fb.top - l.top}px`, width: `${fb.width}px`, height: `${fb.height}px` },
            { left: cs.left, top: cs.top, width: cs.width, height: cs.height },
          ],
          { duration: DUR, easing: EASE },
        );
        continue;
      }
      const dx = f.left - l.left, dy = f.top - l.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      t.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: DUR, easing: EASE });
    }
    settledAt = performance.now() + DUR;
    flipX = lastX; flipY = lastY;
  };

  const shut = (t: HTMLElement) => {
    t.classList.remove("is-open");
    t.style.gridColumn = t.style.gridRow = "";
    unfit(t);
  };

  const collapse = () => {
    if (!open) return;
    const t = open;
    open = null;
    flip(() => shut(t));
  };

  const expand = (t: HTMLElement) => {
    if (open === t) return;
    flip(() => {
      if (open) shut(open);
      // where the thumbnail sits right now (after undoing any previous expansion)
      const { cols, grow, gap } = vars();
      const W = wall.getBoundingClientRect(), r = t.getBoundingClientRect();
      const cell = (W.width - gap * (cols - 1)) / cols;
      const col = Math.round((r.left - W.left) / (cell + gap));
      const row = Math.round((r.top - W.top) / (cell + gap));
      // landscape photos get a (grow+1) × grow block, portrait grow × (grow+1)
      const land = ratio(t) >= 1;
      const sc = Math.min(cols, land ? grow + 1 : grow), sr = land ? grow : grow + 1;
      // grow right/down from this cell; near the right edge grow left instead,
      // so the original cell (under the cursor) is always inside the block
      const c = Math.max(0, Math.min(col, cols - sc));
      t.style.gridColumn = `${c + 1} / span ${sc}`;
      t.style.gridRow = `${row + 1} / span ${sr}`;
      t.classList.add("is-open");
      fit(t);
      open = t;
    });
  };
  new ResizeObserver(() => open && fit(open)).observe(wall);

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
