import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";

import { EmptyState, PageHeader, SectionContainer } from "@/components/shared";
import { useLibraryStore } from "@/stores/libraryStore";

import { LibraryCard } from "./LibraryCard";
import {
  ALL_LIBRARY_CATEGORIES,
  CATEGORIES,
  CONTINENTS,
  DIFFICULTIES,
  FASHION_CATEGORIES,
  LIBRARY_SEGMENTS,
  READING_TIMES,
  SORTS,
  isFashionCategory,
  type CategoryId,
  type ContinentId,
  type DifficultyId,
  type LibrarySegmentId,
  type ReadingTimeId,
  type SortId,
} from "../data/taxonomy";
import { useBrowseArticles } from "../hooks/useBrowseArticles";
import { useLibrarySubscriptionTier } from "../hooks/useLibrarySubscriptionTier";
import { sortArticles, type LibraryQuery } from "../lib/filter";
import { getResourceAccessState } from "../lib/access-tier";

const routeApi = getRouteApi("/geolibrary/browse");

function ChipRow<T extends string>({
  label,
  options,
  active,
  onSelect,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  active: string;
  onSelect: (id: T | "all") => void;
}) {
  return (
    <div>
      <p className="text-[0.6rem] uppercase tracking-[0.22em] text-foreground/50">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[{ id: "all" as const, label: "All" }, ...options].map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={active === option.id}
            onClick={() => onSelect(option.id as T | "all")}
            className={
              active === option.id
                ? "rounded-full border border-bronze/55 bg-bronze/15 px-3 py-1.5 text-xs text-bronze-glow"
                : "rounded-full border border-bronze/15 px-3 py-1.5 text-xs text-foreground/55 transition-colors motion-fast hover:border-bronze/40 hover:text-foreground"
            }
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Faceted browse surface. All filter state lives in the URL. */
export function LibraryBrowse() {
  const search = routeApi.useSearch();
  const navigate = useNavigate({ from: "/geolibrary/browse" });
  const bookmarks = useLibraryStore((s) => s.bookmarks);
  const progress = useLibraryStore((s) => s.progress);
  const toggleBookmark = useLibraryStore((s) => s.toggleBookmark);
  const { tier, signedIn } = useLibrarySubscriptionTier();

  const segment = (search.segment as LibrarySegmentId | "all" | undefined) ?? "geography";
  const browseQuery: LibraryQuery = {
    q: search.q,
    continent: search.continent as ContinentId | "all",
    difficulty: search.difficulty as DifficultyId | "all",
    time: search.time as ReadingTimeId | "all",
    category: search.category as CategoryId | "all",
    segment,
    sort: search.sort as SortId,
    saved: search.saved,
  };
  const categoryOptions =
    segment === "fashion"
      ? FASHION_CATEGORIES
      : segment === "all"
        ? ALL_LIBRARY_CATEGORIES
        : CATEGORIES;

  const { articles: browseResults, loading, error } = useBrowseArticles(browseQuery, bookmarks);
  const results = sortArticles(browseResults, search.sort as SortId);

  const pageSize = search.pageSize ?? 12;
  const totalResults = results.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const currentPage = Math.min(Math.max(1, search.page ?? 1), totalPages);
  const pagedResults = results.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const set = (patch: Partial<typeof search>) => {
    const preservePage = "page" in patch || "pageSize" in patch;
    navigate({
      search: (prev: typeof search) => ({
        ...prev,
        ...patch,
        ...(preservePage ? {} : { page: 1 }),
      }),
    });
  };

  if (error) {
    return (
      <SectionContainer>
        <EmptyState title="Could not load the library" description={error} />
      </SectionContainer>
    );
  }

  return (
    <SectionContainer>
      <PageHeader
        eyebrow="GVRZE Library"
        title={segment === "fashion" ? "Browse Fashion" : "Browse the library"}
        description={
          segment === "fashion"
            ? "Streetwear, culture and the next wave — filter by category, difficulty and reading time."
            : "Filter every entry by continent, category, difficulty and reading time."
        }
      />

      <div className="glass-panel surface-gradient mt-8 space-y-5 rounded-2xl p-6">
        <label className="block">
          <span className="sr-only">Search the library</span>
          <input
            type="search"
            value={search.q}
            onChange={(event) => set({ q: event.target.value })}
            placeholder={
              segment === "fashion"
                ? "Search streetwear, gorpcore, gaming collabs, Indian labels…"
                : "Search countries, capitals, rivers, landmarks…"
            }
            className="w-full rounded-xl border border-bronze/20 bg-[oklch(0.14_0.006_60/0.6)] px-4 py-3 text-sm text-foreground placeholder:text-foreground/50 focus-visible:border-bronze/50 focus-visible:outline-none"
          />
        </label>
        <ChipRow
          label="Segment"
          options={LIBRARY_SEGMENTS}
          active={segment}
          onSelect={(id) =>
            set({
              segment: id,
              category: "all",
            })
          }
        />
        {segment !== "fashion" ? (
          <ChipRow
            label="Continent"
            options={CONTINENTS}
            active={search.continent}
            onSelect={(id) => set({ continent: id })}
          />
        ) : null}
        <ChipRow
          label="Category"
          options={categoryOptions}
          active={search.category}
          onSelect={(id) =>
            set({
              category: id,
              ...(id !== "all"
                ? { segment: isFashionCategory(id) ? "fashion" : "geography" }
                : {}),
            })
          }
        />
        <ChipRow
          label="Difficulty"
          options={DIFFICULTIES}
          active={search.difficulty}
          onSelect={(id) => set({ difficulty: id })}
        />
        <ChipRow
          label="Reading time"
          options={READING_TIMES}
          active={search.time}
          onSelect={(id) => set({ time: id })}
        />
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[0.6rem] uppercase tracking-[0.22em] text-foreground/50">Sort</p>
          {SORTS.map((sort) => (
            <button
              key={sort.id}
              type="button"
              aria-pressed={search.sort === sort.id}
              onClick={() => set({ sort: sort.id })}
              className={
                search.sort === sort.id
                  ? "rounded-full border border-bronze/55 bg-bronze/15 px-3 py-1.5 text-xs text-bronze-glow"
                  : "rounded-full border border-bronze/15 px-3 py-1.5 text-xs text-foreground/55 hover:border-bronze/40 hover:text-foreground"
              }
            >
              {sort.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={search.saved}
            onClick={() => set({ saved: !search.saved })}
            className={
              search.saved
                ? "ml-auto rounded-full border border-bronze/55 bg-bronze/15 px-3 py-1.5 text-xs text-bronze-glow"
                : "ml-auto rounded-full border border-bronze/15 px-3 py-1.5 text-xs text-foreground/55 hover:border-bronze/40 hover:text-foreground"
            }
          >
            Saved only
          </button>
        </div>
      </div>

      <p className="mt-6 text-xs text-foreground/50" aria-live="polite">
        {loading
          ? "Loading…"
          : `${totalResults} ${totalResults === 1 ? "entry" : "entries"}${totalPages > 1 ? ` · page ${currentPage} of ${totalPages}` : ""}`}
      </p>

      {!loading && totalResults === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No entries match those filters"
            description="Try widening the continent or reading-time filter, or clear the search."
          />
          <Link
            to="/geolibrary/browse"
            search={{
              q: "",
              continent: "all",
              difficulty: "all",
              time: "all",
              category: "all",
              segment: "geography",
              sort: "popular",
              saved: false,
              page: 1,
              pageSize: 12,
              view: "grid",
            }}
            className="mt-4 inline-block text-xs text-bronze hover:text-bronze-glow"
          >
            Clear all filters
          </Link>
        </div>
      ) : (
        <div className="mb-8 mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pagedResults.map((article) => (
            <LibraryCard
              key={article.slug}
              article={article}
              saved={bookmarks.includes(article.slug)}
              progress={progress[article.slug] ?? 0}
              onToggleBookmark={toggleBookmark}
              accessState={getResourceAccessState(article.minAccessTier, tier, signedIn)}
            />
          ))}
        </div>
      )}

      {!loading && totalPages > 1 ? (
        <nav
          aria-label="Browse pagination"
          className="mb-8 flex items-center justify-center gap-3 text-sm text-foreground/60"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => set({ page: currentPage - 1 })}
            className="rounded-full border border-bronze/20 px-4 py-2 transition-colors motion-fast hover:border-bronze/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => set({ page: currentPage + 1 })}
            className="rounded-full border border-bronze/20 px-4 py-2 transition-colors motion-fast hover:border-bronze/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      ) : null}
    </SectionContainer>
  );
}
