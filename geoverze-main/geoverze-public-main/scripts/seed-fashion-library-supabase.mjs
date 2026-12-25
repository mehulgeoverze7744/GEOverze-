/**
 * Idempotent Fashion Library seed for Supabase (uses service role from .env.local).
 * Does not print secrets. Run: node scripts/seed-fashion-library-supabase.mjs
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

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
    publishedAt: "2026-12-22T10:00:00+00:00",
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
    publishedAt: "2026-12-22T11:00:00+00:00",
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
    publishedAt: "2026-12-21T10:00:00+00:00",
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
    publishedAt: "2026-12-20T10:00:00+00:00",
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

async function main() {
  const env = loadEnv();
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const service = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
    process.exit(1);
  }

  const admin = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  await admin.from("library_creators").upsert(
    {
      handle: "gvrze-studio",
      display_name: "GVRZE Studio",
      role: "Official GVRZE Library Creator",
      bio: "The official editorial team behind GVRZE Library — geography, maps, cultural insights, and the Fashion desk.",
      art_key: "gvrze-emblem",
      verified: true,
      location: "Mumbai, India",
      joined_at: "2024-01-01",
    },
    { onConflict: "handle" },
  );

  const results = [];

  for (const article of ARTICLES) {
    const blocks = parseBlocks(article.slug);
    const minutes = Math.max(5, Math.round(wordCount(blocks) / 220));
    const seoTitle = `${article.title} — GVRZE Library`;

    const row = {
      id: article.id,
      slug: article.slug,
      title: article.title,
      dek: article.dek,
      subject_category: article.category,
      continent: article.continent,
      difficulty: article.difficulty,
      author_handle: "gvrze-studio",
      status: "published",
      resource_kind: "article",
      language: "English",
      country: article.country,
      region: article.region,
      published_at: article.publishedAt,
      read_time_minutes: minutes,
      tags: article.tags,
      featured: false,
      min_access_tier: article.minAccessTier,
      seo_meta_title: seoTitle,
      seo_meta_description: article.dek,
      seo_og_title: seoTitle,
      seo_og_description: article.dek,
      seo_canonical_path: `/geolibrary/article/${article.slug}`,
      cover_art_key: `/assets/geolibrary/articles/${article.slug}.jpg`,
      cover_label: article.title,
      updated_at: new Date().toISOString(),
    };

    const { data: upserted, error: upsertError } = await admin
      .from("library_resources")
      .upsert(row, { onConflict: "slug" })
      .select("id, slug, status, subject_category")
      .single();

    if (upsertError) {
      results.push({ slug: article.slug, ok: false, error: upsertError.message });
      continue;
    }

    const resourceId = upserted.id;

    await admin.from("library_resource_stats").upsert(
      { resource_id: resourceId, view_count: 0, like_count: 0, bookmark_count: 0 },
      { onConflict: "resource_id" },
    );

    await admin.from("library_resource_blocks").delete().eq("resource_id", resourceId);

    const blockRows = blocks.map((block, position) => ({
      id: randomUUID(),
      resource_id: resourceId,
      position,
      kind: dbKind(block),
      payload: toPayload(block),
    }));

    const { error: blockError } = await admin.from("library_resource_blocks").insert(blockRows);
    if (blockError) {
      results.push({ slug: article.slug, ok: false, error: blockError.message });
      continue;
    }

    results.push({
      slug: article.slug,
      ok: true,
      resourceId,
      blocks: blockRows.length,
      minutes,
      category: upserted.subject_category,
    });
  }

  console.log(JSON.stringify({ seeded: results }, null, 2));
  if (results.some((r) => !r.ok)) process.exit(1);
}

await main();