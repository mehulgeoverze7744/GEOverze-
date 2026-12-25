import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "src");
const skip = new Set(["routeTree.gen.ts", "ggamingPaths.ts", "play.tsx", "play.$.tsx"]);

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "node_modules" || ent.name === ".output") continue;
      walk(p);
    } else if (/\.(ts|tsx|css)$/.test(ent.name) && !skip.has(ent.name)) {
      let c = fs.readFileSync(p, "utf8");
      const orig = c;
      c = c.replaceAll('"/play/', '"/ggaming/');
      c = c.replaceAll("'/play/", "'/ggaming/");
      c = c.replaceAll('to: "/play"', 'to: "/ggaming"');
      c = c.replaceAll("to: '/play'", "to: '/ggaming'");
      c = c.replaceAll('pathname === "/play"', 'pathname === "/ggaming"');
      c = c.replaceAll("pathname === '/play'", "pathname === '/ggaming'");
      c = c.replaceAll('pathname === "/play/"', 'pathname === "/ggaming/"');
      c = c.replaceAll('startsWith("/play/")', 'startsWith("/ggaming/")');
      c = c.replaceAll("startsWith('/play/')", "startsWith('/ggaming/')");
      c = c.replaceAll('startsWith("/play")', 'startsWith("/ggaming")');
      c = c.replaceAll('href="/play"', 'href="/ggaming"');
      c = c.replaceAll("#lets-play-page", "#ggaming-page");
      if (c !== orig) fs.writeFileSync(p, c);
    }
  }
}

walk(root);
console.log("path migration complete");