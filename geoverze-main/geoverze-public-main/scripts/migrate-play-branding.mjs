import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "src");
const skip = new Set(["routeTree.gen.ts", "gamingPaths.ts", "play.tsx", "play.$.tsx"]);

const pathFixes = [
  [/to="\/play"/g, 'to="/gaming"'],
  [/to='\/play'/g, "to='/gaming'"],
  [/to: nav\?\.to \?\? "\/play"/g, 'to: nav?.to ?? "/gaming"'],
  [/to: "\/play"/g, 'to: "/gaming"'],
  [/\| "\/play"/g, '| "/gaming"'],
];

const brandFixes = [
  [/Let's Play/g, "Gaming"],
  [/Let’s Play/g, "Gaming"],
  [/LET'S PLAY/g, "GGAMING"],
];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "node_modules" || ent.name === ".output") continue;
      walk(p);
    } else if (/\.(ts|tsx|css)$/.test(ent.name) && !skip.has(ent.name)) {
      let c = fs.readFileSync(p, "utf8");
      const orig = c;
      for (const [re, rep] of pathFixes) c = c.replace(re, rep);
      for (const [re, rep] of brandFixes) {
        if (p.includes(`${path.sep}features${path.sep}play${path.sep}lib${path.sep}gamingPaths`)) continue;
        c = c.replace(re, rep);
      }
      if (c !== orig) fs.writeFileSync(p, c);
    }
  }
}

walk(root);
console.log("branding migration complete");