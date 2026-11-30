import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "../..");

function walkTsx(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (name === "node_modules" || name === "test-results") continue;
      walkTsx(full, out);
    } else if (/\.(tsx|ts|css)$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

test("no alternate StorefrontFooter component remains in the app", () => {
  const offenders = walkTsx(ROOT).filter((file) => {
    if (file.endsWith("canonicalFooter.test.ts")) return false;
    const text = readFileSync(file, "utf8");
    return (
      /from\s+["'][^"']*StorefrontFooter/.test(text) ||
      /<StorefrontFooter[\s/>]/.test(text) ||
      /gvrze-storefront-footer/.test(text)
    );
  });
  assert.deepEqual(offenders, []);
});

test("gstore styles do not hide the canonical root footer", () => {
  const tryOnCss = readFileSync(join(ROOT, "features/store/tryon/try-on.css"), "utf8");
  const gmakeCss = readFileSync(join(ROOT, "features/store/gmake/gmake-studio.css"), "utf8");
  assert.equal(tryOnCss.includes("footer:not("), false);
  assert.equal(gmakeCss.includes("footer:not("), false);
  assert.equal(gmakeCss.includes("footer.mt-auto"), false);
});

test("root layout owns the single site Footer", () => {
  const root = readFileSync(join(ROOT, "routes/__root.tsx"), "utf8");
  assert.match(root, /import \{ Footer \} from "@\/components\/layout\/Footer"/);
  assert.match(root, /<Footer \/>/);
});