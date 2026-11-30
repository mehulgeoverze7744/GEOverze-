import { libraryCategories, regions } from "@/lib/catalog";
import type { LibraryResource } from "@/features/library/types";

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export interface LibraryStatsSummary {
  total: number;
  published: number;
  draft: number;
  pending: number;
  archived: number;
  featured: number;
  views: number;
  bookmarks: number;
  topArticle: LibraryResource | undefined;
}

export function summarizeLibrary(list: LibraryResource[]): LibraryStatsSummary {
  const by = (status: string) => list.filter((item) => item.status === status).length;
  return {
    total: list.length,
    published: by("published"),
    draft: by("draft"),
    pending: by("pending"),
    archived: by("archived"),
    featured: list.filter((item) => item.featured).length,
    views: list.reduce((sum, item) => sum + item.views, 0),
    bookmarks: list.reduce((sum, item) => sum + item.bookmarks, 0),
    topArticle: [...list].sort((a, b) => b.views - a.views)[0],
  };
}

function normalize(values: number[]) {
  const max = Math.max(1, ...values);
  return values.map((value) => Math.round((value / max) * 100));
}

export function libraryViewsSeries(list: LibraryResource[]) {
  const totals = Array.from({ length: 12 }, (_, month) =>
    list.reduce((sum, item) => sum + (item.viewsSeries[month] ?? 0), 0),
  );
  return normalize(totals);
}

export function libraryCategorySeries(list: LibraryResource[]) {
  const labels = [...libraryCategories];
  const counts = labels.map((label) => list.filter((item) => item.category === label).length);
  return {
    labels: labels.map((label) => label.split(" ")[0] ?? label),
    series: normalize(counts),
    counts,
  };
}

export function libraryRegionSeries(list: LibraryResource[]) {
  const counts = regions.map((region) => list.filter((item) => item.region === region).length);
  return { labels: regions.map((r) => r.slice(0, 3)), series: normalize(counts) };
}

export function topArticles(list: LibraryResource[], limit = 5) {
  return [...list]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.views - a.views)
    .slice(0, limit);
}

export function popularCategories(list: LibraryResource[], limit = 5) {
  const map = new Map<string, number>();
  for (const item of list) map.set(item.category, (map.get(item.category) ?? 0) + item.views);
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, views]) => ({ label, views }));
}

export function findResource(list: LibraryResource[], id: string) {
  return list.find((item) => item.id === id || item.slug === id);
}
