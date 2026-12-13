// Writes smaller copies of homepage images next to the originals, so the page
// can serve them through srcset: `name.webp` -> `name-<w>w.webp`.
// Run after adding or replacing an image:  node scripts/make-variants.mjs
import sharp from "sharp";
import { readdir } from "node:fs/promises";
import path from "node:path";

const JOBS = [
  { dir: "public/images/events", widths: [480] },
  { dir: "public/images/works", widths: [960], only: /^(paperpilot-|hackwall-demo-)/ },
  { dir: "public/images/avatar", widths: [400] },
];

for (const job of JOBS) {
  for (const f of await readdir(job.dir)) {
    if (!f.endsWith(".webp") || /-\d+w\.webp$/.test(f)) continue;
    if (job.only && !job.only.test(f)) continue;
    const src = path.join(job.dir, f);
    const { width } = await sharp(src).metadata();
    for (const w of job.widths) {
      if (w >= width) continue;
      const out = src.replace(/\.webp$/, `-${w}w.webp`);
      await sharp(src).resize(w).webp({ quality: 78, alphaQuality: 90, effort: 6 }).toFile(out);
      console.log(out);
    }
  }
}
