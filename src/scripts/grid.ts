// Press G to show the 12-column layout grid (Esc hides it). The overlay is
// drawn with the same width, column count and gap tokens as the page, so what
// it shows is the grid the layout really uses.
const root = document.documentElement;
const tag = document.querySelector<HTMLElement>("[data-grid-tag]");

function describe() {
  if (!tag) return;
  const css = getComputedStyle(root);
  const cols = css.getPropertyValue("--cols").trim();
  const gap = parseFloat(css.getPropertyValue("--col-gap"));
  const page = document.querySelector<HTMLElement>(".page");
  const width = page ? Math.round(page.getBoundingClientRect().width) : 0;
  tag.textContent = `${cols} 栏 · 内容宽 ${width} · 栏距 ${gap}`;
}

function typing(t: EventTarget | null) {
  return t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])");
}

addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || typing(e.target)) return;
  if (e.key === "g" || e.key === "G") {
    describe();
    root.toggleAttribute("data-grid");
  } else if (e.key === "Escape") {
    root.removeAttribute("data-grid");
  }
});

addEventListener("resize", () => {
  if (root.hasAttribute("data-grid")) describe();
});
