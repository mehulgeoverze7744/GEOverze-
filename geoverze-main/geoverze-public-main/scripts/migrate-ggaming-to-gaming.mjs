/**
 * One-shot migration: Ggaming → Gaming (URLs /gaming, legacy /ggaming and /play 308).
 * Run from geoverze-public-main: node scripts/migrate-ggaming-to-gaming.mjs
 */
import fs from "node:fs";
import path from "node:path";

const appRoot = process.cwd();
const srcRoot = path.join(appRoot, "src");
const routesDir = path.join(srcRoot, "routes");

const SKIP_FILES = new Set(["routeTree.gen.ts"]);
const SKIP_DIRS = new Set(["node_modules", ".output", ".wrangler"]);

const gamingPathsTs = `/** Canonical Gaming section URL prefix (formerly Ggaming /ggaming, Let's Play /play). */
export const GAMING_STOREFRONT_PREFIX = "/gaming";

/** Legacy public prefix — permanent 308 to /gaming. */
export const GGAMING_LEGACY_PREFIX = "/ggaming";

/** Older legacy prefix — permanent 308 to /gaming. */
export const PLAY_LEGACY_PREFIX = "/play";

export function rewriteLegacyPlayPathname(pathname: string): string {
  if (pathname === "/play" || pathname === "/play/") {
    return GAMING_STOREFRONT_PREFIX;
  }
  if (pathname.startsWith("/play/")) {
    return \`\${GAMING_STOREFRONT_PREFIX}/\${pathname.slice("/play/".length)}\`;
  }
  return pathname;
}

export function rewriteLegacyGgamingPathname(pathname: string): string {
  if (pathname === GGAMING_LEGACY_PREFIX || pathname === \`\${GGAMING_LEGACY_PREFIX}/\`) {
    return GAMING_STOREFRONT_PREFIX;
  }
  if (pathname.startsWith(\`\${GGAMING_LEGACY_PREFIX}/\`)) {
    return \`\${GAMING_STOREFROT_PREFIX}/\${pathname.slice(\`\${GGAMING_LEGACY_PREFIX}/\`.length)}\`;
  }
  return pathname;
}

/** Chain /play and /ggaming legacy paths to /gaming. */
export function rewriteToGamingPathname(pathname: string): string {
  return rewriteLegacyGgamingPathname(rewriteLegacyPlayPathname(pathname));
}

export function isLegacyPlayPathname(pathname: string): boolean {
  return pathname === "/play" || pathname === "/play/" || pathname.startsWith("/play/");
}

export function isLegacyGgamingPathname(pathname: string): boolean {
  return (
    pathname === GGAMING_LEGACY_PREFIX ||
    pathname === \`\${GGAMING_LEGACY_PREFIX}/\` ||
    pathname.startsWith(\`\${GGAMING_LEGACY_PREFIX}/\`)
  );
}

export function isGamingPathname(pathname: string): boolean {
  return (
    pathname === GAMING_STOREFRONT_PREFIX ||
    pathname === \`\${GAMING_STOREFRONT_PREFIX}/\` ||
    pathname.startsWith(\`\${GAMING_STOREFRONT_PREFIX}/\`)
  );
}

/** @deprecated Use isGamingPathname */
export function isGgamingPathname(pathname: string): boolean {
  return isGamingPathname(pathname);
}

/** Location (path + query + hash) for a 308 Location header. */
export function rewriteLegacyPlayLocation(input: {
  pathname: string;
  search?: string;
  hash?: string;
}): string {
  const pathname = rewriteToGamingPathname(input.pathname);
  const search = input.search ?? "";
  const hash = input.hash ?? "";
  return \`\${pathname}\${search}\${hash}\`;
}

export function rewriteLegacyGgamingLocation(input: {
  pathname: string;
  search?: string;
  hash?: string;
}): string {
  return rewriteLegacyPlayLocation(input);
}

export const GAMING_HUB_ROUTE = GAMING_STOREFRONT_PREFIX;

/** @deprecated */
export const GGAMING_HUB_ROUTE = GAMING_HUB_ROUTE;
/** @deprecated */
export const GGAMING_STOREFRONT_PREFIX = GAMING_STOREFRONT_PREFIX;
`;

// fix typo in template
const gamingPathsContent = gamingPathsTs.replace(
  "GAMING_STOREFROT_PREFIX",
  "GAMING_STOREFRONT_PREFIX",
);

fs.writeFileSync(path.join(srcRoot, "features/play/lib/gamingPaths.ts"), gamingPathsContent);

// Rename route files ggaming.* → gaming.*
for (const name of fs.readdirSync(routesDir)) {
  if (name.startsWith("ggaming.") && name.endsWith(".tsx")) {
    const next = name.replace(/^ggaming\./, "gaming.");
    fs.renameSync(path.join(routesDir, name), path.join(routesDir, next));
  }
}

// Replace layout route: had ggaming.tsx → now need gaming.tsx from old layout
const oldLayout = path.join(routesDir, "ggaming.tsx");
const newLayout = path.join(routesDir, "gaming.tsx");
if (fs.existsSync(oldLayout)) {
  let layout = fs.readFileSync(oldLayout, "utf8");
  layout = layout
    .replace(/GgamingLayout/g, "GamingLayout")
    .replace(/id="ggaming-page"/g, 'id="gaming-page"')
    .replace(/\/ggaming/g, "/gaming")
    .replace('createFileRoute("/gaming")', 'createFileRoute("/gaming")');
  fs.writeFileSync(newLayout, layout);
  fs.unlinkSync(oldLayout);
}

// Legacy /ggaming redirects
const ggamingRedirectLayout = `import { createFileRoute, redirect } from "@tanstack/react-router";

import { rewriteLegacyGgamingLocation } from "@/features/play/lib/gamingPaths";

/** Legacy /ggaming index — 308 to /gaming, query string preserved. */
export const Route = createFileRoute("/ggaming")({
  beforeLoad: ({ location }) => {
    throw redirect({
      href: rewriteLegacyGgamingLocation({
        pathname: location.pathname,
        search: location.searchStr,
        hash: location.hash,
      }),
      replace: true,
      statusCode: 308,
    });
  },
});
`;
fs.writeFileSync(path.join(routesDir, "ggaming.tsx"), ggamingRedirectLayout);

const ggamingSplat = `import { createFileRoute, redirect } from "@tanstack/react-router";

import { rewriteLegacyGgamingLocation } from "@/features/play/lib/gamingPaths";

/** Legacy /ggaming/* — 308 to /gaming/*, query string preserved. */
export const Route = createFileRoute("/ggaming/$")({
  beforeLoad: ({ location }) => {
    throw redirect({
      href: rewriteLegacyGgamingLocation({
        pathname: location.pathname,
        search: location.searchStr,
        hash: location.hash,
      }),
      replace: true,
      statusCode: 308,
    });
  },
});
`;
fs.writeFileSync(path.join(routesDir, "ggaming.$.tsx"), ggamingSplat);

function walk(dir, fn) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, fn);
    else fn(p);
  }
}

const TEXT_EXT = /\.(ts|tsx|css|mjs|json|xml|md)$/;

walk(srcRoot, (file) => {
  const base = path.basename(file);
  if (SKIP_FILES.has(base)) return;
  if (!TEXT_EXT.test(file)) return;
  if (file.endsWith("gamingPaths.ts")) return;
  if (file.endsWith(path.join("routes", "ggaming.tsx"))) return;
  if (file.endsWith(path.join("routes", "ggaming.$.tsx"))) return;

  let c = fs.readFileSync(file, "utf8");
  const orig = c;

  c = c.replaceAll("@/features/play/lib/ggamingPaths", "@/features/play/lib/gamingPaths");
  c = c.replaceAll("./ggamingPaths", "./gamingPaths");
  c = c.replaceAll("ggamingPaths.test.ts", "gamingPaths.test.ts");
  c = c.replaceAll("ggamingPaths.ts", "gamingPaths.ts");

  c = c.replaceAll("isGgamingHubPath", "isGamingHubPath");
  c = c.replaceAll("isGgamingPathname", "isGamingPathname");

  c = c.replaceAll('createFileRoute("/ggaming', 'createFileRoute("/gaming');
  c = c.replaceAll("to: '/ggaming", "to: '/gaming");
  c = c.replaceAll('to: "/ggaming', 'to: "/gaming');
  c = c.replaceAll('to="/ggaming', 'to="/gaming');
  c = c.replaceAll("to='/ggaming", "to='/gaming");
  c = c.replaceAll('href="/ggaming', 'href="/gaming');
  c = c.replaceAll("href='/ggaming", "href='/gaming");
  c = c.replaceAll('"/ggaming', '"/gaming');
  c = c.replaceAll("'/ggaming", "'/gaming");
  c = c.replaceAll("`/ggaming", "`/gaming");

  c = c.replaceAll("GGAMING_HUB_ROUTE", "GAMING_HUB_ROUTE");
  c = c.replaceAll("GGAMING_STOREFRONT_PREFIX", "GAMING_STOREFRONT_PREFIX");
  c = c.replaceAll("GSTORE_MENU_GGAMING", "GSTORE_MENU_GAMING");

  c = c.replaceAll("ggaming-", "gaming-");
  c = c.replaceAll('id="gaming-page"', 'id="gaming-page"'); // idempotent
  c = c.replaceAll("#gaming-page", "#gaming-page");

  c = c.replaceAll("Ggaming", "Gaming");
  c = c.replaceAll("GGAMING", "GAMING");

  if (c !== orig) fs.writeFileSync(file, c);
});

// Route files named gaming.* may still reference /ggaming in strings — second pass on routes only
for (const name of fs.readdirSync(routesDir)) {
  if (!name.endsWith(".tsx")) continue;
  const p = path.join(routesDir, name);
  let c = fs.readFileSync(p, "utf8");
  const orig = c;
  if (name !== "ggaming.tsx" && name !== "ggaming.$.tsx") {
    c = c.replaceAll("/ggaming", "/gaming");
  }
  if (c !== orig) fs.writeFileSync(p, c);
}

// Tests & package.json at app root
for (const rel of ["package.json", "public/sitemap.xml", "vercel.json", "scripts/migrate-play-branding.mjs"]) {
  const p = path.join(appRoot, rel);
  if (!fs.existsSync(p)) continue;
  let c = fs.readFileSync(p, "utf8");
  const orig = c;
  c = c.replaceAll("/ggaming", "/gaming");
  c = c.replaceAll("Ggaming", "Gaming");
  c = c.replaceAll("ggamingPaths", "gamingPaths");
  if (rel === "vercel.json" && !c.includes('"source": "/ggaming"')) {
    const insert = `,
    {
      "source": "/ggaming",
      "destination": "/gaming",
      "permanent": true
    },
    {
      "source": "/ggaming/:path*",
      "destination": "/gaming/:path*",
      "permanent": true
    }`;
    c = c.replace('"redirects": [', `"redirects": [${insert}`);
  }
  if (c !== orig) fs.writeFileSync(p, c);
}

// Rename test file
const oldTest = path.join(srcRoot, "features/play/lib/ggamingPaths.test.ts");
const newTest = path.join(srcRoot, "features/play/lib/gamingPaths.test.ts");
if (fs.existsSync(oldTest)) {
  fs.renameSync(oldTest, newTest);
}

if (fs.existsSync(path.join(srcRoot, "features/play/lib/ggamingPaths.ts"))) {
  fs.unlinkSync(path.join(srcRoot, "features/play/lib/ggamingPaths.ts"));
}

console.log("migrate-ggaming-to-gaming: done");