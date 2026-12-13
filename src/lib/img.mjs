// Build-time helpers for images under public/: a srcset from the variants that
// scripts/make-variants.mjs writes, and a tiny blurred placeholder to paint
// behind each image while the real one downloads.
import sharp from "sharp";
import { existsSync } from "node:fs";
import path from "node:path";

const file = (src) => path.join(process.cwd(), "public", src.split("?")[0]);
const cache = new Map();

async function info(src) {
  if (!cache.has(src)) {
    cache.set(src, (async () => {
      const f = file(src);
      if (!existsSync(f) || !/\.(webp|jpe?g|png)$/i.test(f)) return null;
      const img = sharp(f);
      const { width, hasAlpha } = await img.metadata();
      const tiny = await img.clone().resize(20).webp({ quality: 40 }).toBuffer();
      // a cut-out (transparent corners, a figure) would show the blur box around it
      if (hasAlpha) return { width, blur: null };
      return { width, blur: `data:image/webp;base64,${tiny.toString("base64")}` };
    })());
  }
  return cache.get(src);
}

/** "a-480w.webp 480w, a.webp 1000w", or undefined when no variant exists. */
export async function srcsetFor(src, url = (s) => s) {
  const meta = await info(src);
  if (!meta) return undefined;
  const [base, query] = src.split("?");
  const parts = [];
  for (const w of [400, 480, 960]) {
    const v = base.replace(/\.webp$/, `-${w}w.webp`);
    if (w < meta.width && existsSync(file(v))) parts.push(`${url(v + (query ? `?${query}` : ""))} ${w}w`);
  }
  if (!parts.length) return undefined;
  parts.push(`${url(src)} ${meta.width}w`);
  return parts.join(", ");
}

/** A CSS background that shows a blurred preview until the image paints. */
export async function placeholder(src) {
  const meta = await info(src);
  return meta?.blur ? `background-image:url(${meta.blur});background-size:cover;background-position:center` : "";
}
