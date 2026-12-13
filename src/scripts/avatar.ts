// Hero avatar loop: hard-ish cuts (a 90ms fade) between hand-drawn frames.
// Reduced motion keeps the base frame; the loop pauses while off screen.
const SEQ: [string, number][] = [
  ["base", 2000], ["blink", 150], ["base", 1500], ["smile", 1200], ["tilt", 1200],
  ["base", 800], ["wave", 1400], ["base", 1500], ["blink", 150], ["base", 1000], ["cap", 1400],
];

const box = document.querySelector<HTMLElement>("[data-avatar]");
if (box && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const frames = new Map([...box.querySelectorAll<HTMLImageElement>("[data-frame]")].map((im) => [im.dataset.frame!, im]));
  let step = 0, timer = 0, visible = true;
  const show = (name: string) => frames.forEach((im, k) => im.classList.toggle("is-on", k === name));
  const tick = () => {
    const [name, ms] = SEQ[step];
    show(name);
    step = (step + 1) % SEQ.length;
    timer = window.setTimeout(() => visible && tick(), ms);
  };
  // start only once every frame is decoded, so a swap never shows a blank
  Promise.all([...frames.values()].map((im) => im.decode().catch(() => {}))).then(() => {
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) tick();
      if (!visible) clearTimeout(timer);
    }).observe(box);
    tick();
  });
}
