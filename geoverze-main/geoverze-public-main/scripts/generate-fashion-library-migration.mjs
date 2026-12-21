import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const IMG = {
  "FASHION_IMG.body.oversizedDenim": '"/assets/geolibrary/body/fashion-oversized-denim.jpg"',
  "FASHION_IMG.body.boxyTee": '"/assets/geolibrary/body/fashion-boxy-tee.jpg"',
  "FASHION_IMG.body.gorpcorePack": '"/assets/geolibrary/body/fashion-gorpcore-pack.jpg"',
  "FASHION_IMG.body.trailFootwear": '"/assets/geolibrary/body/fashion-trail-footwear.jpg"',
  "FASHION_IMG.body.gamingSetup": '"/assets/geolibrary/body/fashion-gaming-setup.jpg"',
  "FASHION_IMG.body.neonStreet": '"/assets/geolibrary/body/fashion-neon-street.jpg"',
  "FASHION_IMG.body.indiaStreet": '"/assets/geolibrary/body/fashion-india-street.jpg"',
  "FASHION_IMG.body.indiaYouth": '"/assets/geolibrary/body/fashion-india-youth.jpg"',
};

const ARTICLES = [
  {
    id: "b7e14f6a-2c91-4d33-9a70-11c8f0d4a101",
    slug: "big-fits-main-character-energy",
    title: "Big Fits, Main-Character Energy: The New Streetwear Uniform",
    dek: "Oversized tees, baggy denim and relaxed silhouettes are not a mistake — they are the current street uniform. Here is how the cut evolved, and how to wear the volume without looking unstructured.",
    category: "streetwear",
    continent: "global",
    difficulty: "beginner",
    publishedAt: "2026-12-22 10:00:00+00",
    tags: ["streetwear", "oversized", "baggy-denim", "personal-style", "gvrze-studio"],
    minAccessTier: null,
    country: null,
    region: null,
  },
  {
    id: "c8f25a7b-3d02-4e44-8b81-22d9e1e5b202",
    slug: "outside-the-box-gorpcore",
    title: "Outside the Box: How Gorpcore Took Over the Streets",
    dek: "Trail shells and technical sneakers did not suddenly become fashion. Gorpcore named a long leak of outdoor function into city clothes — and some of it is staying.",
    category: "fashion-trends",
    continent: "global",
    difficulty: "intermediate",
    publishedAt: "2026-12-22 11:00:00+00",
    tags: ["gorpcore", "arcteryx", "salomon", "technical-apparel", "streetwear"],
    minAccessTier: "basic",
    country: null,
    region: null,
  },
  {
    id: "d9e36b8c-4e13-4f55-9c92-33eaf2f6c303",
    slug: "fashion-meets-gaming",
    title: "Respawn Your Fit: How Gaming Is Leveling Up Streetwear",
    dek: "Esports kits, avatar skins and verified house collabs — from Louis Vuitton × League of Legends to Balenciaga × Fortnite — are teaching a generation to treat outfits like loadouts.",
    category: "fashion-gaming",
    continent: "global",
    difficulty: "intermediate",
    publishedAt: "2026-12-21 10:00:00+00",
    tags: ["gaming", "esports", "digital-fashion", "collaborations", "streetwear"],
    minAccessTier: null,
    country: null,
    region: null,
  },
  {
    id: "e0f47c9d-5f24-4066-ad03-44fbe3a7d404",
    slug: "rise-of-indian-streetwear",
    title: "Made in India, Worn Everywhere: The New Wave of Indian Streetwear",
    dek: "Huemn, NorBlack NorWhite, Almost Gods, VegNonVeg and a generation of independent labels are writing Indian streetwear as a scene — not a souvenir.",
    category: "indian-streetwear",
    continent: "asia",
    difficulty: "intermediate",
    publishedAt: "2026-12-20 10:00:00+00",
    tags: ["indian-streetwear", "huemn", "mumbai", "delhi", "independent-labels"],
    minAccessTier: "basic",
    country: "India",
    region: null,
  },
];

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

function parseBlocks(slug) {
  const path = join(root, `src/features/library/data/article-expanded/${slug}.ts`);
  let raw = readFileSync(path, "utf8");
  for (const [key, value] of Object.entries(IMG)) {
    raw = raw.replaceAll(key, value);
  }
  const match = raw.match(/export const BLOCKS[^=]*=\s*(\[[\s\S]*?\n\];)/);
  if (!match) throw new Error(`Could not parse BLOCKS for ${slug}`);
  return Function(`"use strict"; return (${match[1].slice(0, -1)})`)();
}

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
      return { items: [...block.items], ...(block.ordered ? { ordered: true } : {}) };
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

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function wordCount(blocks) {
  let words = 0;
  for (const block of blocks) {
    const text = [
      block.text,
      block.caption,
      ...(block.items ?? []),
      ...(block.facts ?? []).flatMap((f) => [f.label, f.value]),
      ...(block.leftItems ?? []),
      ...(block.rightItems ?? []),
    ]
      .filter(Boolean)
      .join(" ");
    words += text.trim().split(/\s+/).filter(Boolean).length;
  }
  return words;
}

const lines = [
  "-- Additive GVRZE Library Fashion segment.",
  "-- Idempotent. Does not truncate or rewrite Geography articles.",
  "-- Do not apply to production until reviewed.",
  "",
  "DO $$",
  "DECLARE",
  "  constraint_name text;",
  "BEGIN",
  "  FOR constraint_name IN",
  "    SELECT con.conname",
  "    FROM pg_constraint con",
  "    JOIN pg_class rel ON rel.oid = con.conrelid",
  "    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace",
  "    WHERE nsp.nspname = 'public'",
  "      AND rel.relname = 'library_resources'",
  "      AND con.contype = 'c'",
  "      AND pg_get_constraintdef(con.oid) ILIKE '%subject_category%'",
  "  LOOP",
  "    EXECUTE format('ALTER TABLE public.library_resources DROP CONSTRAINT %I', constraint_name);",
  "  END LOOP;",
  "END $$;",
  "",
  "insert into public.library_creators (",
  "  handle, display_name, role, bio, art_key, verified, location, joined_at",
  ") values (",
  "  'gvrze-studio',",
  "  'GVRZE Studio',",
  "  'Official GVRZE Library Creator',",
  "  'The official editorial team behind GVRZE Library — geography, maps, cultural insights, and the Fashion desk.',",
  "  'gvrze-emblem',",
  "  true,",
  "  'Mumbai, India',",
  "  '2024-01-01'",
  ") on conflict (handle) do update set",
  "  display_name = excluded.display_name,",
  "  role = excluded.role,",
  "  bio = excluded.bio,",
  "  updated_at = now();",
  "",
];

for (const article of ARTICLES) {
  const blocks = parseBlocks(article.slug);
  const minutes = Math.max(5, Math.round(wordCount(blocks) / 220));
  const seoTitle = `${article.title} — GVRZE Library`;
  const minTier = article.minAccessTier === null ? "null" : sqlString(article.minAccessTier);

  lines.push(
    `insert into public.library_resources (`,
    `  id, slug, title, dek, subject_category, continent, difficulty,`,
    `  author_handle, status, resource_kind, language, country, region,`,
    `  published_at, read_time_minutes, tags, featured, min_access_tier,`,
    `  seo_meta_title, seo_meta_description, seo_og_title, seo_og_description,`,
    `  seo_canonical_path, cover_art_key, cover_label`,
    `) values (`,
    `  '${article.id}',`,
    `  ${sqlString(article.slug)},`,
    `  ${sqlString(article.title)},`,
    `  ${sqlString(article.dek)},`,
    `  ${sqlString(article.category)},`,
    `  ${sqlString(article.continent)},`,
    `  ${sqlString(article.difficulty)},`,
    `  'gvrze-studio',`,
    `  'published',`,
    `  'article',`,
    `  'English',`,
    `  ${article.country ? sqlString(article.country) : "null"},`,
    `  ${article.region ? sqlString(article.region) : "null"},`,
    `  '${article.publishedAt}',`,
    `  ${minutes},`,
    `  array[${article.tags.map(sqlString).join(", ")}],`,
    `  false,`,
    `  ${minTier},`,
    `  ${sqlString(seoTitle)},`,
    `  ${sqlString(article.dek)},`,
    `  ${sqlString(seoTitle)},`,
    `  ${sqlString(article.dek)},`,
    `  ${sqlString(`/geolibrary/article/${article.slug}`)},`,
    `  ${sqlString(`/assets/geolibrary/articles/${article.slug}.jpg`)},`,
    `  ${sqlString(article.title)}`,
    `) on conflict (slug) do update set`,
    `  title = excluded.title,`,
    `  dek = excluded.dek,`,
    `  subject_category = excluded.subject_category,`,
    `  continent = excluded.continent,`,
    `  difficulty = excluded.difficulty,`,
    `  author_handle = excluded.author_handle,`,
    `  status = excluded.status,`,
    `  published_at = excluded.published_at,`,
    `  read_time_minutes = excluded.read_time_minutes,`,
    `  tags = excluded.tags,`,
    `  min_access_tier = excluded.min_access_tier,`,
    `  seo_meta_title = excluded.seo_meta_title,`,
    `  seo_meta_description = excluded.seo_meta_description,`,
    `  seo_og_title = excluded.seo_og_title,`,
    `  seo_og_description = excluded.seo_og_description,`,
    `  seo_canonical_path = excluded.seo_canonical_path,`,
    `  cover_art_key = excluded.cover_art_key,`,
    `  cover_label = excluded.cover_label,`,
    `  updated_at = now();`,
    "",
    `insert into public.library_resource_stats (resource_id, view_count, like_count, bookmark_count)`,
    `select id, 0, 0, 0 from public.library_resources where slug = ${sqlString(article.slug)}`,
    `on conflict (resource_id) do nothing;`,
    "",
    `delete from public.library_resource_blocks`,
    `where resource_id = (select id from public.library_resources where slug = ${sqlString(article.slug)});`,
    "",
  );

  blocks.forEach((block, position) => {
    const payload = JSON.stringify(toPayload(block)).replace(/'/g, "''");
    lines.push(
      `insert into public.library_resource_blocks (id, resource_id, position, kind, payload)`,
      `select gen_random_uuid(), id, ${position}, '${dbKind(block)}', '${payload}'::jsonb`,
      `from public.library_resources where slug = ${sqlString(article.slug)};`,
      "",
    );
  });
}

lines.push("NOTIFY pgrst, 'reload schema';", "");

const out = join(root, "supabase/migrations/20261222140000_library_fashion_segment.sql");
writeFileSync(out, lines.join("\n"));
console.log("Wrote", out);
