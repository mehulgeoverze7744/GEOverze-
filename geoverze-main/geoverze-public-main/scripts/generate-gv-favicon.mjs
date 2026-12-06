/**
 * Build GVRZE favicon set from the uploaded white GV monogram.
 * Preserves glyph geometry; knocks out the black field to transparency.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const SOURCE = process.argv[2];
if (!SOURCE) {
  console.error("Usage: node scripts/generate-gv-favicon.mjs <gv-monogram.png>");
  process.exit(1);
}
const OUT = path.join(ROOT, "public");
const MASTER = 1024;

function encodeIco(images) {
  const count = images.length;
  const header = 6 + 16 * count;
  let offset = header;
  const entries = images.map((img) => {
    const entry = { ...img, offset };
    offset += img.png.length;
    return entry;
  });
  const buf = Buffer.alloc(offset);
  buf.writeUInt16LE(0, 0);
  buf.writeUInt16LE(1, 2);
  buf.writeUInt16LE(count, 4);
  entries.forEach((entry, i) => {
    const o = 6 + i * 16;
    buf.writeUInt8(entry.size >= 256 ? 0 : entry.size, o);
    buf.writeUInt8(entry.size >= 256 ? 0 : entry.size, o + 1);
    buf.writeUInt8(0, o + 2);
    buf.writeUInt8(0, o + 3);
    buf.writeUInt16LE(1, o + 4);
    buf.writeUInt16LE(32, o + 6);
    buf.writeUInt32LE(entry.png.length, o + 8);
    buf.writeUInt32LE(entry.offset, o + 12);
    entry.png.copy(buf, entry.offset);
  });
  return buf;
}

const raw = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = raw.info;
const px = raw.data;

let minX = w;
let minY = h;
let maxX = 0;
let maxY = 0;

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const a = px[i + 3];
    const lum = (r + g + b) / 3;
    if (a > 8 && lum > 36) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    if (lum < 18) {
      px[i + 3] = 0;
    } else if (lum < 40) {
      const t = (lum - 18) / (40 - 18);
      px[i] = 255;
      px[i + 1] = 255;
      px[i + 2] = 255;
      px[i + 3] = Math.round(a * t);
    } else {
      px[i] = 255;
      px[i + 1] = 255;
      px[i + 2] = 255;
    }
  }
}

const gw = maxX - minX + 1;
const gh = maxY - minY + 1;
const cropped = await sharp(px, { raw: { width: w, height: h, channels: 4 } })
  .extract({ left: minX, top: minY, width: gw, height: gh })
  .png()
  .toBuffer();

const pad = Math.round(MASTER * 0.09);
const inner = MASTER - pad * 2;
const scale = Math.min(inner / gw, inner / gh);
const dw = Math.round(gw * scale);
const dh = Math.round(gh * scale);
const left = Math.round((MASTER - dw) / 2);
const top = Math.round((MASTER - dh) / 2);

const resizedGlyph = await sharp(cropped)
  .resize(dw, dh, { kernel: sharp.kernel.lanczos3, fit: "fill" })
  .png()
  .toBuffer();

const transparentMaster = await sharp({
  create: {
    width: MASTER,
    height: MASTER,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([{ input: resizedGlyph, left, top }])
  .png()
  .toBuffer();

const blackMaster = await sharp({
  create: {
    width: MASTER,
    height: MASTER,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 1 },
  },
})
  .composite([{ input: resizedGlyph, left, top }])
  .png()
  .toBuffer();

async function writePng(buffer, size, filename, background) {
  const img = sharp(buffer).resize(size, size, { kernel: sharp.kernel.lanczos3 });
  const out = background
    ? await sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background,
        },
      })
        .composite([
          {
            input: await img.png().toBuffer(),
            left: 0,
            top: 0,
          },
        ])
        .png({ compressionLevel: 9 })
        .toFile(path.join(OUT, filename))
    : await img.png({ compressionLevel: 9 }).toFile(path.join(OUT, filename));
  return out;
}

await writePng(transparentMaster, 16, "favicon-16x16.png");
await writePng(transparentMaster, 32, "favicon-32x32.png");
await writePng(transparentMaster, 32, "favicon.png");
await writePng(blackMaster, 180, "apple-touch-icon.png");
await writePng(blackMaster, 192, "android-chrome-192x192.png");
await writePng(blackMaster, 512, "android-chrome-512x512.png");

const ico16 = await sharp(transparentMaster).resize(16, 16).png().toBuffer();
const ico32 = await sharp(transparentMaster).resize(32, 32).png().toBuffer();
const ico48 = await sharp(transparentMaster).resize(48, 48).png().toBuffer();
fs.writeFileSync(path.join(OUT, "favicon.ico"), encodeIco([
  { size: 16, png: ico16 },
  { size: 32, png: ico32 },
  { size: 48, png: ico48 },
]));

const mask256 = await sharp(transparentMaster).resize(256, 256).png().toBuffer();
const maskData = mask256.toString("base64");
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="GVRZE">
  <title>GVRZE</title>
  <defs>
    <mask id="gv" mask-type="alpha">
      <image width="32" height="32" href="data:image/png;base64,${maskData}"/>
    </mask>
  </defs>
  <style>
    .mark { fill: #111111; }
    @media (prefers-color-scheme: dark) {
      .mark { fill: #ffffff; }
    }
  </style>
  <rect class="mark" width="32" height="32" mask="url(#gv)"/>
</svg>
`;
fs.writeFileSync(path.join(OUT, "favicon.svg"), svg);

const manifest = {
  name: "GVRZE",
  short_name: "GVRZE",
  description: "GVRZE is a cinematic geography universe — play, learn and collect your way across the planet.",
  icons: [
    {
      src: "/android-chrome-192x192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/android-chrome-512x512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
  ],
  theme_color: "#000000",
  background_color: "#000000",
  display: "standalone",
  start_url: "/",
};
fs.writeFileSync(path.join(OUT, "site.webmanifest"), `${JSON.stringify(manifest, null, 2)}\n`);

const files = [
  "favicon.ico",
  "favicon.svg",
  "favicon.png",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "apple-touch-icon.png",
  "android-chrome-192x192.png",
  "android-chrome-512x512.png",
  "site.webmanifest",
];
for (const file of files) {
  const stat = fs.statSync(path.join(OUT, file));
  console.log(`${file}\t${stat.size}`);
}
