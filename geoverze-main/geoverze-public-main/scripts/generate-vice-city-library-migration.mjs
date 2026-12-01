import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const blocksPath = join(
  root,
  "src/features/library/data/article-expanded/how-gta-vice-city-locations-compare-real-world-florida.ts",
);
let raw = readFileSync(blocksPath, "utf8");
const imgMap = {
  "IMG.oceanDrive": '"/assets/geolibrary/body/vice-city-ocean-drive-south-beach.jpg"',
  "IMG.artDeco": '"/assets/geolibrary/body/vice-city-miami-art-deco-hotels.jpg"',
  "IMG.littleHavana":
    '"/assets/geolibrary/body/vice-city-little-havana-calle-ocho.jpg"',
  "IMG.starIsland": '"/assets/geolibrary/body/vice-city-star-island-miami.jpg"',
  "IMG.downtown":
    '"/assets/geolibrary/body/vice-city-downtown-miami-skyline.jpg"',
  "IMG.port": '"/assets/geolibrary/body/vice-city-portmiami-cruise.jpg"',
  "IMG.airport":
    '"/assets/geolibrary/body/vice-city-miami-international-airport.jpg"',
  "IMG.coast":
    '"/assets/geolibrary/body/vice-city-florida-coast-causeway.jpg"',
};
for (const [key, value] of Object.entries(imgMap)) {
  raw = raw.replaceAll(key, value);
}
const match = raw.match(/export const BLOCKS[^=]*=\s*(\[[\s\S]*?\n\];)/);
if (!match) throw new Error("Could not parse BLOCKS array");

const blocks = Function(`"use strict"; return (${match[1].slice(0, -1)})`)();

const RESOURCE_ID = "c8f2a6d4-1b3e-4f9a-8c7d-0e02b2c3d479";
const SLUG = "how-gta-vice-city-locations-compare-real-world-florida";

const REFERENCE_BLOCKS = new Set([
  "callout",
  "sizeComparison",
  "timeline",
  "stateGlance",
  "geoDiagram",
  "dualCompare",
  "profileStrip",
  "crossLinks",
]);

function dbKind(block) {
  return REFERENCE_BLOCKS.has(block.kind) ? "reference" : block.kind;
}

function toPayload(block) {
  if (REFERENCE_BLOCKS.has(block.kind)) {
    const { kind, ...rest } = block;
    return { blockType: kind, ...rest };
  }
  switch (block.kind) {
    case "heading":
      return { id: block.id, text: block.text };
    case "paragraph":
      return { text: block.text };
    case "list":
      return {
        items: [...block.items],
        ...(block.ordered ? { ordered: true } : {}),
      };
    case "quote":
      return {
        text: block.text,
        ...(block.attribution ? { attribution: block.attribution } : {}),
      };
    case "image":
      return {
        art: block.art,
        caption: block.caption,
        external_src: block.externalSrc,
        ...(block.credit ? { credit: block.credit } : {}),
      };
    case "facts":
      return {
        title: block.title,
        facts: block.facts.map((f) => ({ label: f.label, value: f.value })),
        ...(block.layout ? { layout: block.layout } : {}),
      };
    case "table":
      return {
        ...(block.title ? { title: block.title } : {}),
        columns: [...block.columns],
        rows: block.rows.map((r) => [...r]),
      };
    case "didYouKnow":
      return block.items ? { items: [...block.items] } : { text: block.text };
    default:
      return block;
  }
}

const title =
  "How GTA Vice City Locations Compare With Real-World Florida";
const dek =
  "Explore how GTA Vice City recreated the atmosphere of 1980s Miami. Discover the real Florida locations behind Ocean Beach, Little Havana, Starfish Island, Downtown Vice City and more.";
const metaDesc = dek;
const tags = [
  "gta-vice-city",
  "grand-theft-auto",
  "miami",
  "florida",
  "gaming-history",
  "real-world-locations",
  "rockstar-games",
];

const lines = [
  "-- Publish GVRZE Library article: GTA Vice City vs real-world Florida",
  "",
  `insert into public.library_resources (`,
  `  id, slug, title, dek, subject_category, continent, difficulty,`,
  `  author_handle, status, resource_kind, language, country, region,`,
  `  published_at, read_time_minutes, tags, featured, min_access_tier,`,
  `  seo_meta_title, seo_meta_description, seo_og_title, seo_og_description,`,
  `  seo_canonical_path`,
  `) values (`,
  `  '${RESOURCE_ID}',`,
  `  '${SLUG}',`,
  `  '${title.replace(/'/g, "''")}',`,
  `  '${dek.replace(/'/g, "''")}',`,
  `  'culture',`,
  `  'north-america',`,
  `  'intermediate',`,
  `  'terra-lingua',`,
  `  'published',`,
  `  'article',`,
  `  'English',`,
  `  'United States',`,
  `  'Florida',`,
  `  '2026-12-01 12:00:00+00',`,
  `  18,`,
  `  array[${tags.map((t) => `'${t}'`).join(", ")}],`,
  `  true,`,
  `  null,`,
  `  '${title.replace(/'/g, "''")} — GVRZE Library',`,
  `  '${metaDesc.replace(/'/g, "''")}',`,
  `  '${title.replace(/'/g, "''")} — GVRZE Library',`,
  `  '${metaDesc.replace(/'/g, "''")}',`,
  `  '/geolibrary/article/${SLUG}'`,
  `) on conflict (slug) do update set`,
  `  title = excluded.title,`,
  `  dek = excluded.dek,`,
  `  subject_category = excluded.subject_category,`,
  `  continent = excluded.continent,`,
  `  difficulty = excluded.difficulty,`,
  `  status = excluded.status,`,
  `  published_at = excluded.published_at,`,
  `  read_time_minutes = excluded.read_time_minutes,`,
  `  tags = excluded.tags,`,
  `  featured = excluded.featured,`,
  `  seo_meta_title = excluded.seo_meta_title,`,
  `  seo_meta_description = excluded.seo_meta_description,`,
  `  seo_og_title = excluded.seo_og_title,`,
  `  seo_og_description = excluded.seo_og_description,`,
  `  seo_canonical_path = excluded.seo_canonical_path,`,
  `  updated_at = now();`,
  "",
  `insert into public.library_resource_stats (resource_id, view_count, like_count, bookmark_count)`,
  `values ('${RESOURCE_ID}', 0, 0, 0)`,
  `on conflict (resource_id) do nothing;`,
  "",
  `delete from public.library_resource_blocks where resource_id = '${RESOURCE_ID}';`,
  "",
];

blocks.forEach((block, position) => {
  const payload = JSON.stringify(toPayload(block)).replace(/'/g, "''");
  lines.push(
    `insert into public.library_resource_blocks (id, resource_id, position, kind, payload)`,
    `values (gen_random_uuid(), '${RESOURCE_ID}', ${position}, '${dbKind(block)}', '${payload}'::jsonb);`,
    "",
  );
});

lines.push("NOTIFY pgrst, 'reload schema';");

const out = join(
  root,
  "supabase/migrations/20261201160000_gta_vice_city_library_article.sql",
);
writeFileSync(out, lines.join("\n"));
console.log("Wrote", out, "with", blocks.length, "blocks");