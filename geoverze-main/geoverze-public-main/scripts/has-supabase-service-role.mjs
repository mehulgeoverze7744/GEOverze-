import { readFileSync } from "node:fs";

function env(name) {
  let v = process.env[name] ?? "";
  if (v) return v.length > 0;
  try {
    const raw = readFileSync(".env.local", "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq < 0) continue;
      if (t.slice(0, eq).trim() === name) {
        return t.slice(eq + 1).trim().length > 10;
      }
    }
  } catch {
    /* ignore */
  }
  return false;
}

console.log(
  JSON.stringify({
    hasServiceRole: env("SUPABASE_SERVICE_ROLE_KEY"),
    hasSupabaseUrl: env("SUPABASE_URL") || env("VITE_SUPABASE_URL"),
  }),
);