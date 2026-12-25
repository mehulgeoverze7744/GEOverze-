/**
 * 1) Applies Fashion category DDL (if SUPABASE_DB_PASSWORD is in .env.local)
 * 2) Seeds four Fashion articles via service role
 *
 * Manual alternative (no DB password locally):
 *   Run supabase/scripts/library_fashion_allow_categories.sql in Supabase SQL Editor,
 *   then: node scripts/seed-fashion-library-supabase.mjs
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv() {
  return Object.fromEntries(
    readFileSync(join(root, ".env.local"), "utf8")
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index), line.slice(index + 1).trim()];
      }),
  );
}

async function runDdlIfConfigured(env) {
  const password = env.SUPABASE_DB_PASSWORD;
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  if (!password || !url) {
    console.log(
      "SKIP_DDL: add SUPABASE_DB_PASSWORD to .env.local, or run supabase/scripts/library_fashion_allow_categories.sql in Supabase SQL Editor.",
    );
    return false;
  }

  const ref = new URL(url).hostname.split(".")[0];
  const ddl = readFileSync(
    join(root, "supabase/scripts/library_fashion_allow_categories.sql"),
    "utf8",
  );

  const { default: pg } = await import("pg");
  const client = new pg.Client({
    host: `db.${ref}.supabase.co`,
    port: 5432,
    user: "postgres",
    password,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query(ddl);
    console.log("DDL_OK: Fashion subject categories allowed.");
    return true;
  } finally {
    await client.end();
  }
}

function runSeed() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["scripts/seed-fashion-library-supabase.mjs"], {
      cwd: root,
      stdio: "inherit",
    });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`seed exit ${code}`))));
  });
}

const env = loadEnv();
const ddlOk = await runDdlIfConfigured(env);
await runSeed();
if (!ddlOk) {
  console.log(
    "If seed reported subject_category constraint errors, apply library_fashion_allow_categories.sql then re-run seed.",
  );
}