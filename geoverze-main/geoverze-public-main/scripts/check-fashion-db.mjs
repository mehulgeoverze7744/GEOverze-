import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const envPath = new URL("../.env.local", import.meta.url);
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1).trim()];
    }),
);

const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error("MISSING_ENV");
  process.exit(1);
}

const sb = createClient(url, key);
const slugs = [
  "big-fits-main-character-energy",
  "outside-the-box-gorpcore",
  "fashion-meets-gaming",
  "rise-of-indian-streetwear",
];

for (const slug of slugs) {
  const cat = await sb
    .from("library_catalogue_resources")
    .select("slug,title,subject_category,status,min_access_tier,published_at,featured")
    .eq("slug", slug)
    .maybeSingle();
  const res = await sb
    .from("library_resources")
    .select("id,slug,status,subject_category")
    .eq("slug", slug)
    .maybeSingle();
  const blocks = res.data?.id
    ? await sb
        .from("library_resource_blocks")
        .select("id", { count: "exact", head: true })
        .eq("resource_id", res.data.id)
    : { count: 0 };
  console.log(
    JSON.stringify({
      slug,
      catalogue: cat.data ?? null,
      catalogueErr: cat.error?.message ?? null,
      resource: res.data ?? null,
      blockCount: blocks.count ?? 0,
    }),
  );
}