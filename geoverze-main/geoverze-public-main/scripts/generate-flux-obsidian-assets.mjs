/**
 * Derives FLUX Obsidian product photos from existing FLUX Crimson masters.
 * Recolours red fabric / studio backdrop only — print, labels and skin are preserved.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FLUX_DIR = path.resolve(
  __dirname,
  "../public/assets/gvrze-storefront/best-sellers/flux",
);

const OBSIDIAN = { r: 44, g: 44, b: 48 };
const OBSIDIAN_BG = { r: 28, g: 28, b: 32 };

function luminance(r, g, b) {
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255;
}

function saturation(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function hueDeg(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return h;
}

function isNearWhite(r, g, b) {
  return r > 188 && g > 182 && b > 178;
}

function isBlack(r, g, b) {
  return r + g + b < 74;
}

function isSkin(r, g, b) {
  const sum = r + g + b;
  return sum > 200 && sum < 620 && r > g && g > b * 0.72 && r < 235 && g < 215;
}

/** GVRZE white outline, anti-aliasing and warm halos (not garment). */
function isPrintPixel(r, g, b) {
  const lum = luminance(r, g, b);
  const s = saturation(r, g, b);
  if (lum > 0.53) return true;
  if (lum > 0.39 && s < 0.34) return true;
  if (r > 205 && g > 178 && b > 168) return true;
  if (lum > 0.36 && r > g + 14 && g > 78 && b > 68) return true;
  return false;
}

function isRedGarmentOrBackdrop(r, g, b) {
  const lum = luminance(r, g, b);
  const s = saturation(r, g, b);
  const h = hueDeg(r, g, b);
  if (isPrintPixel(r, g, b) || isNearWhite(r, g, b) || isBlack(r, g, b) || isSkin(r, g, b)) {
    return false;
  }
  if (lum > 0.7) return false;
  const redHue = h <= 45 || h >= 315;
  if (!redHue) return false;
  if (s < 0.08 && lum > 0.25) return false;
  if (r < 48 && g < 48 && b < 52) return false;
  return s > 0.1 || lum < 0.38;
}

function toObsidianShade(lum, backdrop = false) {
  const base = backdrop ? OBSIDIAN_BG : OBSIDIAN;
  const factor = 0.42 + lum * 0.9;
  return [
    Math.min(255, Math.round(base.r * factor)),
    Math.min(255, Math.round(base.g * factor)),
    Math.min(255, Math.round(base.b * factor)),
  ];
}

function hasRedCast(r, g, b) {
  return r > g + 10 && r > b + 10;
}

function recolorPixel(r, g, b) {
  if (isBlack(r, g, b)) return [r, g, b];
  if (isSkin(r, g, b)) return [r, g, b];

  if (isPrintPixel(r, g, b) || isNearWhite(r, g, b)) {
    const lum = luminance(r, g, b);
    const s = saturation(r, g, b);
    if (lum > 0.4 && s < 0.52) {
      const v = Math.min(255, Math.round(228 + lum * 32));
      return [v, v, v];
    }
    return [r, g, b];
  }

  let out = [r, g, b];

  if (isRedGarmentOrBackdrop(r, g, b)) {
    const lum = luminance(r, g, b);
    out = toObsidianShade(lum, lum < 0.3);
  } else if (hasRedCast(r, g, b) && luminance(r, g, b) < 0.62) {
    // Studio rim light / fringe still reading crimson after the first pass.
    out = toObsidianShade(luminance(r, g, b), luminance(r, g, b) < 0.32);
  }

  if (hasRedCast(out[0], out[1], out[2]) && luminance(out[0], out[1], out[2]) < 0.6) {
    const lum = luminance(out[0], out[1], out[2]);
    out = toObsidianShade(lum, lum < 0.32);
  }

  return out;
}

async function recolorImage(input, output) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [nr, ng, nb] = recolorPixel(r, g, b);
    data[i] = nr;
    data[i + 1] = ng;
    data[i + 2] = nb;
  }

  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: info.channels },
  })
    .jpeg({ quality: 93, mozjpeg: true })
    .toFile(output);
}

const PAIRS = [
  ["flux-crimson-front.jpg", "flux-obsidian-front.jpg"],
  ["flux-crimson-back-graphic.jpg", "flux-obsidian-back-graphic.jpg"],
  ["flux-crimson-back-model.jpg", "flux-obsidian-back-model.jpg"],
];

for (const [src, dest] of PAIRS) {
  const inPath = path.join(FLUX_DIR, src);
  const outPath = path.join(FLUX_DIR, dest);
  await recolorImage(inPath, outPath);
  console.log(`Wrote ${dest}`);
}