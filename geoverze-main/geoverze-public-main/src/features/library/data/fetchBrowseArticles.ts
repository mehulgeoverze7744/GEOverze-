import { supabase } from "@/lib/supabase/client";

import { LIBRARY_CATALOGUE } from "../lib/library-catalogue";
import type { Article } from "./articles";
import { mapResourceRowToArticle } from "./library-mapper";
import type { LibraryQuery } from "../lib/filter";
import { filterArticles } from "../lib/filter";
import { mergeFashionCatalogueFixtures } from "../lib/merge-fashion-fixtures";
import { readingTimeBucket } from "../data/taxonomy";

/** Server-side browse query over published catalogue metadata. */
export async function fetchBrowseArticles(query: LibraryQuery): Promise<Article[]> {
  let request = supabase.from(LIBRARY_CATALOGUE).select("*");

  const q = query.q.trim();
  if (q.length > 0) {
    request = request.textSearch("search_vector", q, { type: "websearch", config: "english" });
  }

  if (query.continent !== "all") {
    request = request.eq("continent", query.continent);
  }
  if (query.difficulty !== "all") {
    request = request.eq("difficulty", query.difficulty);
  }
  if (query.category !== "all") {
    request = request.eq("subject_category", query.category);
  } else if (query.segment === "fashion") {
    request = request.in("subject_category", [
      "streetwear",
      "fashion-trends",
      "fashion-gaming",
      "indian-streetwear",
    ]);
  } else if (query.segment === "geography") {
    request = request.in("subject_category", [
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
    ]);
  }

  switch (query.sort) {
    case "quickest":
      request = request.order("read_time_minutes", { ascending: true });
      break;
    case "newest":
    case "popular":
    case "bookmarked":
    default:
      request = request.order("published_at", { ascending: false, nullsFirst: false });
      break;
  }

  const { data: rows, error } = await request;
  if (error) throw new Error(`Failed to browse GVRZE Library: ${error.message}`);

  let articles = mergeFashionCatalogueFixtures(
    (rows ?? []).map((row) => mapResourceRowToArticle(row)),
  );
  articles = filterArticles({ ...query, time: "all" }, [], articles);

  if (query.time !== "all") {
    articles = articles.filter((a) => readingTimeBucket(a.minutes) === query.time);
  }

  return articles;
}
