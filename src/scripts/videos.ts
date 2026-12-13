// Muted looping clips in the works cards: play only while on screen, and not
// at all when the visitor prefers reduced motion (the poster frame stays).
const clips = document.querySelectorAll<HTMLVideoElement>("video[data-autoplay]");
const still = window.matchMedia("(prefers-reduced-motion: reduce)");

if (clips.length && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting && !still.matches) v.play().catch(() => {});
        else v.pause();
      }
    },
    { threshold: 0.2 },
  );
  clips.forEach((v) => io.observe(v));
}
