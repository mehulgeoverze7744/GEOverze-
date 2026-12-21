import { isLibraryMediaPath } from "@/lib/supabase/library-media";
import type { Tables, Enums } from "@/lib/supabase/database.types";
import type { Article, ArticleBlock } from "@/features/library/data/articles";
import { parseLibraryAccessTier } from "@/features/library/lib/access-tier";
import type { Collection } from "@/features/library/data/collections";
import { GVRZE_STUDIO_HANDLE, type Creator } from "@/features/library/data/creators";
import type { CategoryId, ContinentId, DifficultyId } from "@/features/library/data/taxonomy";

type CatalogueRow = Tables<"library_catalogue_resources">;
type ResourceRow = Tables<"library_resources">;
type BlockRow = Tables<"library_resource_blocks">;
type CollectionRow = Tables<"library_collections">;
type CreatorRow = Tables<"library_creators">;
type ArticleSourceRow = ResourceRow | CatalogueRow;

function aggregateCount(value: number | string | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.trunc(value));
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.max(0, Math.trunc(parsed));
  }
  return 0;
}

function readEngagement(row: ArticleSourceRow) {
  const catalogue = row as CatalogueRow;
  if ("view_count" in catalogue || "like_count" in catalogue || "bookmark_count" in catalogue) {
    return {
      views: aggregateCount(catalogue.view_count),
      likes: aggregateCount(catalogue.like_count),
      bookmarks: aggregateCount(catalogue.bookmark_count),
    };
  }

  return { views: 0, likes: 0, bookmarks: 0 };
}

const ALLOWED_CATEGORIES: readonly CategoryId[] = [
  "countries",
  "capitals",
  "flags",
  "landmarks",
  "physical",
  "oceans",
  "culture",
  "climate",
  "heritage",
  "basics",
  "streetwear",
  "fashion-trends",
  "fashion-gaming",
  "indian-streetwear",
];

function asCategoryId(value: string): CategoryId {
  return ALLOWED_CATEGORIES.includes(value as CategoryId) ? (value as CategoryId) : "basics";
}

function asContinentId(value: string): ContinentId {
  const allowed: ContinentId[] = [
    "africa",
    "asia",
    "europe",
    "north-america",
    "south-america",
    "oceania",
    "antarctica",
    "global",
  ];
  return allowed.includes(value as ContinentId) ? (value as ContinentId) : "global";
}

function asDifficultyId(value: Enums<"library_difficulty">): DifficultyId {
  if (value === "beginner" || value === "intermediate" || value === "advanced") return value;
  return "advanced";
}

export function mapBlockPayloadToArticleBlock(
  kind: Enums<"library_block_kind">,
  payload: Record<string, unknown>,
): ArticleBlock {
  switch (kind) {
    case "heading":
      return {
        kind: "heading",
        id: String(payload['id'] ?? "section"),
        text: String(payload['text'] ?? ""),
      };
    case "paragraph":
      return { kind: "paragraph", text: String(payload['text'] ?? "") };
    case "list":
      return {
        kind: "list",
        items: (payload['items'] as string[] | undefined) ?? [],
        ordered: Boolean(payload['ordered']),
      };
    case "quote":
      return {
        kind: "quote",
        text: String(payload['text'] ?? ""),
        ...(payload['attribution'] ? { attribution: String(payload['attribution']) } : {}),
      };
    case "image": {
      const storagePath = payload['storage_path']
        ? String(payload['storage_path'])
        : isLibraryMediaPath(String(payload['art'] ?? ""))
          ? String(payload['art'])
          : undefined;
      const externalSrc = payload['external_src'] ? String(payload['external_src']) : undefined;
      return {
        kind: "image",
        art: String(payload['art'] ?? ""),
        caption: String(payload['caption'] ?? ""),
        ...(storagePath ? { storagePath } : {}),
        ...(externalSrc ? { externalSrc } : {}),
        ...(payload['credit'] ? { credit: String(payload['credit']) } : {}),
      };
    }
    case "map":
      return {
        kind: "map",
        region: String(payload['region'] ?? ""),
        caption: String(payload['caption'] ?? ""),
      };
    case "facts":
      return {
        kind: "facts",
        title: String(payload['title'] ?? ""),
        facts: (payload['facts'] as { label: string; value: string }[] | undefined) ?? [],
        ...(payload['layout'] === "survival-cards" ? { layout: "survival-cards" as const } : {}),
      };
    case "table":
      return {
        kind: "table",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        columns: (payload['columns'] as string[] | undefined) ?? [],
        rows: (payload['rows'] as string[][] | undefined) ?? [],
      };
    case "didYouKnow":
      return {
        kind: "didYouKnow",
        ...(payload['text'] ? { text: String(payload['text']) } : {}),
        ...(payload['items'] ? { items: payload['items'] as string[] } : {}),
      };
    case "reference":
      return mapReferencePayloadToArticleBlock(payload);
    default:
      return { kind: "paragraph", text: JSON.stringify(payload) };
  }
}

function mapReferencePayloadToArticleBlock(payload: Record<string, unknown>): ArticleBlock {
  const blockType = String(payload['blockType'] ?? payload['block'] ?? "");
  switch (blockType) {
    case "callout":
      return {
        kind: "callout",
        variant: payload['variant'] as Extract<ArticleBlock, { kind: "callout" }>["variant"],
        text: String(payload['text'] ?? ""),
      };
    case "sizeComparison":
      return {
        kind: "sizeComparison",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        items: (payload['items'] as { label: string; areaKm2: number }[] | undefined) ?? [],
      };
    case "timeline":
      return {
        kind: "timeline",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        events: (payload['events'] as { date: string; text: string }[] | undefined) ?? [],
      };
    case "stateGlance":
      return {
        kind: "stateGlance",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        states:
          (payload['states'] as
            { name: string; fields: { label: string; value: string }[] }[] | undefined) ?? [],
      };
    case "geoDiagram":
      return {
        kind: "geoDiagram",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        nodes: (payload['nodes'] as string[] | undefined) ?? [],
      };
    case "dualCompare":
      return {
        kind: "dualCompare",
        title: String(payload['title'] ?? ""),
        leftTitle: String(payload['leftTitle'] ?? ""),
        leftItems: (payload['leftItems'] as string[] | undefined) ?? [],
        rightTitle: String(payload['rightTitle'] ?? ""),
        rightItems: (payload['rightItems'] as string[] | undefined) ?? [],
      };
    case "profileStrip":
      return {
        kind: "profileStrip",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        profiles:
          (payload['profiles'] as { name: string; theme: string; text: string }[] | undefined) ?? [],
      };
    case "crossLinks":
      return {
        kind: "crossLinks",
        ...(payload['title'] ? { title: String(payload['title']) } : {}),
        links:
          (payload['links'] as { label: string; href: string; description?: string }[] | undefined) ??
          [],
      };
    default:
      return { kind: "paragraph", text: JSON.stringify(payload) };
  }
}

export function mapResourceRowToArticle(
  row: ArticleSourceRow,
  blocks: readonly BlockRow[] = [],
): Article {
  const engagement = readEngagement(row);

  return {
    slug: row.slug ?? "",
    ...("id" in row && row.id ? { resourceId: row.id } : {}),
    title: row.title ?? "",
    dek: row.dek ?? "",
    category: asCategoryId(row.subject_category ?? ""),
    continent: asContinentId(row.continent ?? ""),
    difficulty: asDifficultyId((row.difficulty ?? "beginner") as Enums<"library_difficulty">),
    minutes: row.read_time_minutes ?? 0,
    publishedAt:
      row.published_at?.slice(0, 10) ??
      ("created_at" in row && row.created_at ? row.created_at.slice(0, 10) : ""),
    creator: GVRZE_STUDIO_HANDLE,
    tags: row.tags ?? [],
    views: engagement.views,
    likes: engagement.likes,
    bookmarks: engagement.bookmarks,
    coverArtKey: row.cover_art_key,
    minAccessTier: parseLibraryAccessTier(row.min_access_tier),
    blocks: blocks.map((block) =>
      mapBlockPayloadToArticleBlock(block.kind, (block.payload ?? {}) as Record<string, unknown>),
    ),
  };
}

export function mapCollectionRowToCollection(
  row: CollectionRow,
  articleSlugs: readonly string[],
): Collection {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    art: row.art_key,
    category: asCategoryId(row.subject_category),
    continent: asContinentId(row.continent),
    curator: GVRZE_STUDIO_HANDLE,
    featured: row.featured,
    articles: articleSlugs,
    followers: 0,
  };
}

export function mapCreatorRowToCreator(row: CreatorRow): Creator {
  return {
    handle: row.handle,
    name: row.display_name,
    role: row.role,
    bio: row.bio,
    art: row.art_key,
    verified: row.verified,
    followers: 0,
    likes: 0,
    featuredCollection: row.featured_collection_slug ?? "",
    location: row.location ?? "",
    joinedAt: row.joined_at,
  };
}

export type PublishedArticleRow = ResourceRow & {
  library_resource_blocks?: Pick<BlockRow, "id">[] | null;
};

export type PublishedCollectionRow = CollectionRow & {
  library_collection_items?:
    { position: number; library_resources: Pick<ResourceRow, "slug"> | null }[] | null;
};

