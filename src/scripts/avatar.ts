// Hero doodle avatar: hard cuts between hand-drawn frames, like a flipbook.
// Hovering it waves back. Reduced motion keeps the base frame; the loop pauses
// while the avatar is off screen.
const SEQ: [string, number][] = [
  ["base", 1800], ["blink", 140], ["base", 1200], ["happy", 1000], ["base", 600],
  ["wave", 1400], ["base", 1200], ["tea", 1600], ["base", 900], ["blink", 140],
  ["base", 1000], ["tilt", 1200], ["base", 900], ["cap", 1400],
];

const box = document.querySelector<HTMLElement>("[data-avatar]");
if (box && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const frames = new Map([...box.querySelectorAll<HTMLImageElement>("[data-frame]")].map((im) => [im.dataset.frame!, im]));
  let step = 0, timer = 0, visible = true, hovering = false;
  const show = (name: string) => frames.forEach((im, k) => im.classList.toggle("is-on", k === name));
  const tick = () => {
    clearTimeout(timer);
    if (!visible || hovering) return;
    const [name, ms] = SEQ[step];
    show(name);
    step = (step + 1) % SEQ.length;
    timer = window.setTimeout(tick, ms);
  };
  Promise.all([...frames.values()].map((im) => im.decode().catch(() => {}))).then(() => {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) tick(); else clearTimeout(timer);
    }).observe(box);
    box.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      hovering = true; clearTimeout(timer); show("wave");
    });
    box.addEventListener("pointerleave", () => {
      if (!hovering) return;
      hovering = false; show("happy");
      timer = window.setTimeout(() => { step = 0; tick(); }, 700);
    });
    box.addEventListener("click", () => {
      // touch: a tap gets a wave too
      clearTimeout(timer); show("wave");
      timer = window.setTimeout(tick, 1400);
    });
  });
}
