import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { AnimatedSection, EmptyState, SectionContainer } from "@/components/shared";
import { useLibraryStore } from "@/stores/libraryStore";

import { ContinueReadingSection } from "./ContinueReadingSection";
import { LibraryCard } from "./LibraryCard";
import { LibraryHorizontalRail } from "./LibraryHorizontalRail";
import { LibrarySegmentNav } from "./LibrarySegmentNav";
import { SHOW_FASHION_HOME_CATEGORY_RAIL } from "../lib/library-fashion-ui";
import { usePublishedArticles } from "../hooks/usePublishedArticles";
import { useLibrarySubscriptionTier } from "../hooks/useLibrarySubscriptionTier";
import { getResourceAccessState } from "../lib/access-tier";
import { articlesInSegment, trendingArticles } from "../lib/filter";
import { LibraryCategoryRail } from "./LibraryCategoryRail";
import { FASHION_CATEGORIES } from "../data/taxonomy";
import "../styles/library-fashion.css";

const fashionTrendingSearch = {
  q: "",
  continent: "all" as const,
  difficulty: "all" as const,
  time: "all" as const,
  category: "all" as const,
  segment: "fashion" as const,
  sort: "trending" as const,
  saved: false,
  page: 1,
  pageSize: 12,
  view: "grid" as const,
};

/** Independent Fashion editorial landing — does not replace Geography home. */
export function LibraryFashionHome() {
  const bookmarks = useLibraryStore((s) => s.bookmarks);
  const toggleBookmark = useLibraryStore((s) => s.toggleBookmark);
  const { tier, signedIn } = useLibrarySubscriptionTier();
  const { articles, error } = usePublishedArticles();

  const fashionArticles = useMemo(() => articlesInSegment(articles, "fashion"), [articles]);
  const trending = useMemo(
    () => trendingArticles(Math.max(4, fashionArticles.length), fashionArticles),
    [fashionArticles],
  );

  if (error) {
    return (
      <SectionContainer>
        <EmptyState title="Fashion desk is unavailable" description={error} />
      </SectionContainer>
    );
  }

  return (
    <div id="gvrze-library-fashion">
      <header className="library-fashion-hero">
        <div className="library-fashion-hero__overlay" aria-hidden />
        <SectionContainer className="library-fashion-hero__content relative z-10 flex min-h-[inherit] flex-col justify-start pb-16 pt-10 sm:pb-20 sm:pt-12">
          <LibrarySegmentNav active="fashion" tone="on-dark" />
          <p className="library-fashion-hero__eyebrow mt-8">Fashion / Style / Culture</p>
          <h1 className="library-fashion-hero__title">Fashion is more than what you wear.</h1>
          <p className="library-fashion-hero__dek">
            From streetwear movements to digital culture, discover the trends, identities and
            creative forces shaping what comes next.
          </p>
          <Link to="/glibrary/browse" search={fashionTrendingSearch} className="library-fashion-hero__cta">
            Browse the catalogue
            <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.8} aria-hidden />
          </Link>
        </SectionContainer>
        <div className="library-fashion-hero__fade" aria-hidden />
      </header>

      <div className="library-fashion-plate library-fashion-plate--ready">
        <SectionContainer className="min-w-0 pt-10 pb-4">
          {SHOW_FASHION_HOME_CATEGORY_RAIL ? (
            <LibraryCategoryRail
              title="Explore Fashion"
              description="Streetwear, trends, gaming culture and Indian labels."
              categories={FASHION_CATEGORIES}
              browseSearchExtras={{ segment: "fashion" }}
            />
          ) : null}

          <ContinueReadingSection catalogue={fashionArticles} />

          <LibraryHorizontalRail
            title="Trending in Fashion"
            description="What's moving the culture right now."
            viewAllTo="/glibrary/browse"
            viewAllSearch={fashionTrendingSearch}
          >
            {trending.map((article) => (
              <LibraryCard
                key={article.slug}
                article={article}
                inRail
                saved={bookmarks.includes(article.slug)}
                onToggleBookmark={toggleBookmark}
                accessState={getResourceAccessState(article.minAccessTier, tier, signedIn)}
              />
            ))}
          </LibraryHorizontalRail>

          <AnimatedSection className="mt-16 mb-8">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-foreground/45">
              GVRZE Studio
            </p>
            <h2 className="mt-2 text-xl font-light tracking-tight sm:text-2xl">
              The official fashion desk
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground/70">
              Independent editorial from GVRZE Studio — streetwear, youth culture and the clothes
              people actually wear. Geography remains next door in Glibrary.
            </p>
          </AnimatedSection>
        </SectionContainer>
      </div>
    </div>
  );
}
