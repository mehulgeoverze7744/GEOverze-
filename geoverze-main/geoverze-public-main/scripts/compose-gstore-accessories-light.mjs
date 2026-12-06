/**
 * Compose the Accessories category card from the four live Gstore sticker sheets.
 * Does not modify catalogue product images.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SHEET_DIR = path.join(ROOT, "src/assets/geostore");
const OUT = path.join(ROOT, "public/assets/gvrze-storefront/gstore-accessories-light.webp");

const CANVAS_W = 1752;
const CANVAS_H = 1388;
const IVORY = { r: 246, g: 244, b: 240 };

const SHEETS = [
  { file: "different-by-default.jpg", x: -40, y: -36, width: 820, rotate: -3.2 },
  { file: "off-the-map.jpg", x: 968, y: -42, width: 820, rotate: 2.6 },
  { file: "main-character-energy.jpg", x: -46, y: 842, width: 820, rotate: 2.9 },
  { file: "the-random-archive.jpg", x: 974, y: 834, width: 820, rotate: -2.1 },
];

function knockOutPaper(data) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const min = Math.min(r, g, b);
    const avg = (r + g + b) / 3;
    if (min >= 244 && avg >= 248) {
      data[i + 3] = 0;
    } else if (min >= 226 && avg >= 232) {
      const t = (min - 226) / (244 - 226);
      data[i + 3] = Math.round(data[i + 3] * (1 - t));
    }
  }
}

async function prepareSheet({ file, width, rotate }) {
  const input = path.join(SHEET_DIR, file);
  const resized = await sharp(input)
    .rotate()
    .resize({ width, kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  knockOutPaper(resized.data);

  const png = await sharp(resized.data, {
    raw: { width: resized.info.width, height: resized.info.height, channels: 4 },
  })
    .rotate(rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const meta = await sharp(png).metadata();
  return { png, width: meta.width ?? width, height: meta.height ?? width };
}

async function dropShadow(png, width, height) {
  const alpha = await sharp(png)
    .ensureAlpha()
    .extractChannel("alpha")
    .blur(9)
    .raw()
    .toBuffer();

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = 28;
    rgba[i * 4 + 1] = 25;
    rgba[i * 4 + 2] = 23;
    rgba[i * 4 + 3] = Math.round(alpha[i] * 0.2);
  }

  return sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

const layers = [];
for (const sheet of SHEETS) {
  const prepared = await prepareSheet(sheet);
  const shadow = await dropShadow(prepared.png, prepared.width, prepared.height);
  layers.push({
    input: shadow,
    left: Math.round(sheet.x + 8),
    top: Math.round(sheet.y + 10),
  });
  layers.push({
    input: prepared.png,
    left: Math.round(sheet.x),
    top: Math.round(sheet.y),
  });
}

await sharp({
  create: {
    width: CANVAS_W,
    height: CANVAS_H,
    channels: 3,
    background: IVORY,
  },
})
  .composite(layers)
  .webp({ quality: 86, effort: 6 })
  .toFile(OUT);

const out = await sharp(OUT).metadata();
console.log(`wrote ${out.width}x${out.height} ${fs.statSync(OUT).size} bytes → ${OUT}`);
