import fs from "node:fs";
import path from "node:path";

const root = path.resolve("src");
const extra = [
  path.resolve("public/sitemap.xml"),
  path.resolve("src/features/store/lib/gstoreStorefrontPath.ts"),
];

const SKIP_DIR = new Set(["node_modules", ".output", "assets"]);

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx|js|mjs|xml|md)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

function rewrite(source) {
  let next = source;
  next = next.replace(/(["'`])\/geostore\b/g, "$1/gstore");
  next = next.replace(/\$\{origin\}\/geostore\b/g, "${origin}/gstore");
  next = next.replace(/https:\/\/gvrze\.com\/geostore\b/g, "https://gvrze.com/gstore");
  next = next.replace(/— \/geostore\b/g, "— /gstore");
  next = next.replace(/createFileRoute\("\/geostore\b/g, 'createFileRoute("/gstore');
  return next;
}

const files = [...walk(root), ...extra.filter((p) => fs.existsSync(p))];
let changed = 0;
for (const file of files) {
  const rel = path.relative(process.cwd(), file).replaceAll("\\", "/");
  if (rel.includes("gstoreStorefrontPath.test.ts")) continue;
  if (rel.endsWith("gstoreStorefrontPath.ts")) continue;
  const before = fs.readFileSync(file, "utf8");
  const after = rewrite(before);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed += 1;
    console.log(rel);
  }
}
console.log(`updated ${changed} files`);
