import type { LinkProps } from "@tanstack/react-router";

import { supabase } from "@/lib/supabase/client";

import { ARTICLES } from "./articles";
import { GVRZE_STUDIO } from "./creators";
import { isFashionCategory } from "../data/taxonomy";
import { LIBRARY_CATALOGUE } from "../lib/library-catalogue";
import type { LibraryHit } from "../lib/search";
import { kindIcon } from "../data/taxonomy";

function mergeFashionSearchHits(
  query: string,
  hits: GlobalLibrarySearchHit[],
  limit: number,
): GlobalLibrarySearchHit[] {
  const needle = query.toLowerCase();
  const seen = new Set(hits.map((hit) => hit.id));
  for (const article of ARTICLES.filter((item) => isFashionCategory(item.category))) {
    const id = `lib-${article.slug}`;
    if (seen.has(id)) continue;
    const haystack = `${article.title} ${article.dek} ${article.tags.join(" ")}`.toLowerCase();
    if (!haystack.includes(needle)) continue;
    hits.push({
      id,
      group: "articles",
      title: article.title,
      meta: `GVRZE Library · ${article.minutes} min read`,
      to: `/geolibrary/article/${article.slug}` as NonNullable<LinkProps["to"]>,
      score: 80,
    });
  }
  return hits.slice(0, limit);
}

export type GlobalLibrarySearchHit = {
  id: string;
  group: "articles";
  title: string;
  meta: string;
  to: NonNullable<LinkProps["to"]>;
  score: number;
};

/** FTS over published library resources for global search and library search. */
export async function fetchLibrarySearchHits(
  query: string,
  limit = 12,
): Promise<GlobalLibrarySearchHit[]> {
  const q = query.trim();
  if (q.length === 0) return [];

  const { data, error } = await supabase
    .from(LIBRARY_CATALOGUE)
    .select("slug, title, read_time_minutes, dek")
    .textSearch("search_vector", q, { type: "websearch", config: "english" })
    .limit(limit);

  if (error) throw new Error(`Library search failed: ${error.message}`);

  const hits = (data ?? []).map((row, index) => ({
    id: `lib-${row.slug}`,
    group: "articles" as const,
    title: row.title ?? "",
    meta: `GVRZE Library · ${row.read_time_minutes} min read`,
    to: `/geolibrary/article/${row.slug}` as NonNullable<LinkProps["to"]>,
    score: 100 - index,
  }));
  return mergeFashionSearchHits(q, hits, limit);
}

/** Library-scoped search hits for in-app library search utilities. */
export async function fetchLibraryScopedHits(query: string, limit = 24): Promise<LibraryHit[]> {
  const q = query.trim();
  if (q.length === 0) return [];

  const { data, error } = await supabase
    .from(LIBRARY_CATALOGUE)
    .select("slug, title, read_time_minutes")
    .textSearch("search_vector", q, { type: "websearch", config: "english" })
    .limit(limit);

  if (error) throw new Error(`Library search failed: ${error.message}`);

  const hits: LibraryHit[] = (data ?? []).map((row, index) => ({
    id: `a-${row.slug}`,
    kind: "article" as const,
    title: row.title ?? "",
    meta: `Article · ${row.read_time_minutes} min read`,
    score: 100 - index,
    icon: kindIcon("article"),
    target: { type: "article" as const, slug: row.slug ?? "" },
  }));

  const needle = q.toLowerCase();
  for (const article of ARTICLES.filter((item) => isFashionCategory(item.category))) {
    if (hits.some((hit) => hit.target.slug === article.slug)) continue;
    const haystack = `${article.title} ${article.dek} ${article.tags.join(" ")}`.toLowerCase();
    if (!haystack.includes(needle)) continue;
    hits.push({
      id: `a-${article.slug}`,
      kind: "article",
      title: article.title,
      meta: `Article · ${article.minutes} min read`,
      score: 80,
      icon: kindIcon("article"),
      target: { type: "article", slug: article.slug },
    });
  }
  return hits.slice(0, limit);
}

/** Search the official Library creator. Placeholder studio names are not returned. */
export async function fetchCreatorSearchHits(query: string, limit = 8): Promise<LibraryHit[]> {
  const q = query.trim().toLowerCase();
  if (q.length === 0 || limit < 1) return [];

  const creator = GVRZE_STUDIO;
  const matched = [creator.name, creator.handle, creator.role, creator.location].some((value) =>
    value.toLowerCase().includes(q),
  );
  if (!matched) return [];

  return [
    {
      id: `cr-${creator.handle}`,
      kind: "creator" as const,
      title: creator.name,
      meta: `Creator · ${creator.role}`,
      score: 80,
      icon: kindIcon("creator"),
      target: { type: "creator" as const, slug: creator.handle },
    },
  ];
}
