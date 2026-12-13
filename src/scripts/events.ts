// Event photo wall: touch screens have no hover, so a tap "presses" a photo
// (same lifted state as hover); tapping it again, another photo, or outside lets go.
for (const wall of document.querySelectorAll<HTMLElement>("[data-events-wall]")) {
  // grow each photo away from the wall's edges: the scale origin slides from
  // left/top (first column/row) to right/bottom (last), so nothing leaves the wall
  const place = () => {
    const W = wall.getBoundingClientRect();
    for (const ev of wall.querySelectorAll<HTMLElement>(".ev")) {
      const r = ev.getBoundingClientRect();
      const fx = W.width > r.width ? (r.left - W.left) / (W.width - r.width) : 0.5;
      const fy = W.height > r.height ? (r.top - W.top) / (W.height - r.height) : 0.5;
      ev.style.setProperty("--ox", `${Math.round(Math.min(1, Math.max(0, fx)) * 100)}%`);
      ev.style.setProperty("--oy", `${Math.round(Math.min(1, Math.max(0, fy)) * 100)}%`);
    }
  };
  place();
  new ResizeObserver(place).observe(wall);
  const release = () => {
    wall.querySelector(".ev.is-pressed")?.classList.remove("is-pressed");
    wall.classList.remove("has-pressed");
  };
  wall.addEventListener("click", (e) => {
    const ev = (e.target as HTMLElement).closest<HTMLElement>(".ev");
    if (!ev) return;
    const was = ev.classList.contains("is-pressed");
    release();
    if (!was) { ev.classList.add("is-pressed"); wall.classList.add("has-pressed"); }
  });
  document.addEventListener("click", (e) => { if (!wall.contains(e.target as Node)) release(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") release(); });
}
