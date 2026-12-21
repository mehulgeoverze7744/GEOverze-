import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const WIDTHS = [480, 768, 1200, 1600, 1920];

const ASSETS = [
  {
    src: "/assets/geolibrary/articles/big-fits-main-character-energy.jpg",
    role: "article-cover",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Oversized streetwear",
  },
  {
    src: "/assets/geolibrary/articles/outside-the-box-gorpcore.jpg",
    role: "article-cover",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Outdoor technical clothing",
  },
  {
    src: "/assets/geolibrary/articles/fashion-meets-gaming.jpg",
    role: "article-cover",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Esports and gaming culture",
  },
  {
    src: "/assets/geolibrary/articles/rise-of-indian-streetwear.jpg",
    role: "article-cover",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Indian streetwear",
  },
  {
    src: "/assets/geolibrary/fashion/fashion-hero.jpg",
    role: "article-cover",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Fashion editorial hero",
  },
  {
    src: "/assets/geolibrary/body/fashion-oversized-denim.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pixabay / Pexels",
    subject: "Baggy denim",
  },
  {
    src: "/assets/geolibrary/body/fashion-boxy-tee.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Tyler Nix / Pexels",
    subject: "Oversized hoodie",
  },
  {
    src: "/assets/geolibrary/body/fashion-gorpcore-pack.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Hiking pack",
  },
  {
    src: "/assets/geolibrary/body/fashion-trail-footwear.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Trail footwear",
  },
  {
    src: "/assets/geolibrary/body/fashion-gaming-setup.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Gaming setup",
  },
  {
    src: "/assets/geolibrary/body/fashion-neon-street.jpg",
    role: "article-body",
    source: "https://unsplash.com",
    license: "Unsplash License",
    credit: "Unsplash",
    subject: "Night street",
  },
  {
    src: "/assets/geolibrary/body/fashion-india-street.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Indian street nightwear",
  },
  {
    src: "/assets/geolibrary/body/fashion-india-youth.jpg",
    role: "article-body",
    source: "https://www.pexels.com",
    license: "Pexels License",
    credit: "Pexels",
    subject: "Indian youth culture",
  },
];

function variantDir(src) {
  const withoutExt = src.replace(/^\/assets\/geolibrary\//, "").replace(/\.[^.]+$/, "");
  return join(root, "public/assets/geolibrary/responsive", withoutExt);
}

function publicPath(absPath) {
  return absPath.replace(join(root, "public"), "").replaceAll("\\", "/");
}

const entries = {};

for (const asset of ASSETS) {
  const input = join(root, "public", asset.src.replace(/^\//, ""));
  const image = sharp(input);
  const meta = await image.metadata();
  const width = meta.width ?? 1920;
  const height = meta.height ?? 1280;
  const outDir = variantDir(asset.src);
  mkdirSync(outDir, { recursive: true });

  const variants = [];
  const targets = [...new Set([...WIDTHS.filter((w) => w < width), width])].sort((a, b) => a - b);

  for (const target of targets) {
    const resized = sharp(input).resize({ width: target, withoutEnlargement: true });
    const webpAbs = join(outDir, `w${target}.webp`);
    const jpegAbs = join(outDir, `w${target}.jpg`);
    await resized.clone().webp({ quality: 78 }).toFile(webpAbs);
    if (target === width) {
      variants.push({
        width: target,
        webp: publicPath(webpAbs),
        jpeg: asset.src,
      });
    } else {
      await resized.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(jpegAbs);
      variants.push({
        width: target,
        webp: publicPath(webpAbs),
        jpeg: publicPath(jpegAbs),
      });
    }
  }

  entries[asset.src] = {
    role: asset.role,
    width,
    height,
    fallback: asset.src,
    variants,
    source: asset.source,
    license: asset.license,
    credit: asset.credit,
    subject: asset.subject,
    commonsOriginal: `${width}x${height}`,
    upgraded: true,
  };
  console.log(asset.src, width, "x", height, "→", variants.length, "variants");
}

const manifestPath = join(root, "src/features/library/data/library-image-manifest.ts");
let manifest = readFileSync(manifestPath, "utf8");
if (!manifest.includes("big-fits-main-character-energy.jpg")) {
  const insert = Object.entries(entries)
    .map(([src, entry]) => `  ${JSON.stringify(src)}: ${JSON.stringify(entry, null, 2).replace(/\n/g, "\n  ")}`)
    .join(",\n");
  manifest = manifest.replace(/\n\};\s*$/, `,\n${insert}\n};\n`);
  writeFileSync(manifestPath, manifest);
  console.log("Updated library-image-manifest.ts");
} else {
  console.log("Manifest already includes Fashion images");
}
