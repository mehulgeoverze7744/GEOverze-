import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Library } from "lucide-react";

import { cn } from "@/lib/utils";
import { Breadcrumb, SectionContainer } from "@/components/shared";

import { LibrarySegmentNav } from "./LibrarySegmentNav";
import "../styles/library-fashion.css";

type LibraryHeroProps = {
  bookmarkCount: number;
};

/** Glibrary geography hero — bright editorial desk with globe, atlas and mountains. */
export function LibraryHero({ bookmarkCount }: LibraryHeroProps) {
  return (
    <header
      className="geolibrary-hero"
      style={{ backgroundImage: "url('/assets/geolibrary/hero-library-desk.jpg')" }}
    >
      {/* Soft left veil only — keeps the photograph bright and the copy readable. */}
      <div className="geolibrary-hero__overlay" aria-hidden />

      <SectionContainer className="relative z-10 flex min-h-[inherit] flex-col justify-start pb-16 pt-10 sm:pb-20 sm:pt-12">
        <Breadcrumb
          items={[{ label: "Home", to: "/" }, { label: "Glibrary" }]}
          className="mb-4 text-white/70 [&_a]:text-white/60 [&_a:hover]:text-white [&_span.text-bronze]:text-white"
        />
        <LibrarySegmentNav active="geography" tone="on-light" />
        <p className="geolibrary-hero__eyebrow mt-8">Glibrary</p>

        <h1 className="geolibrary-hero__title">
          Know Earth.
          <br />
          One entry at a time.
        </h1>

        <p className="geolibrary-hero__dek">
          Explore the places, people and natural wonders
          <br className="hidden sm:block" />
          that make our world extraordinary.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
          <Link to="/glibrary/browse" className="geolibrary-hero__cta-primary">
            Browse Everything
            <ArrowRight className="ml-2 h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden />
          </Link>

          <Link to="/glibrary/collections" className="geolibrary-hero__cta-secondary">
            <Library className="mr-1.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden />
            Collections
          </Link>
          <Link to="/glibrary/bookmarks" className="geolibrary-hero__cta-secondary">
            <BookOpen className="mr-1.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden />
            Saved
            {bookmarkCount > 0 ? (
              <span className={cn("ml-1 opacity-70")}>({bookmarkCount})</span>
            ) : null}
          </Link>
        </div>
      </SectionContainer>
    </header>
  );
}
