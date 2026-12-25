import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Play, Star, Users } from "lucide-react";
import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";

import { GeoButton } from "@/components/shared";
import { cn } from "@/lib/utils";
import { featuredHeroDestination } from "../data/featuredHeroDestination";
import type { FeaturedHeroSlide } from "../data/featuredHero";
import { DifficultyBadge } from "./Badges";
import { CoverArt } from "./CoverArt";

/** Catalog quiz slides that keep title and badges only in the Ggaming hero. */
const HERO_SLIDES_WITHOUT_META = new Set(["q-flag-blitz", "q-pin-the-place"]);

const FILTERS = [
  { id: "featured", label: "Featured" },
  { id: "popular", label: "Popular" },
] as const;

type CarouselFilter = (typeof FILTERS)[number]["id"];

const HeroSlideLink = forwardRef<
  HTMLAnchorElement,
  {
    slide: FeaturedHeroSlide;
    className?: string;
    children?: ReactNode;
    "aria-label"?: string;
  }
>(function HeroSlideLink({ slide, className, children, "aria-label": ariaLabel }, ref) {
  const dest = featuredHeroDestination(slide);
  const shared = {
    ref,
    className,
    children,
    ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
  };

  if (dest.to === "/ggaming/quiz") {
    return <Link to="/ggaming/quiz" search={dest.search} {...shared} />;
  }
  if (dest.to === "/ggaming/draw-guess") {
    return <Link to="/ggaming/draw-guess" {...shared} />;
  }
  if (dest.to === "/ggaming/geosus") {
    return <Link to="/ggaming/geosus" {...shared} />;
  }
  if (dest.to === "/ggaming/catalogue") {
    return <Link to="/ggaming/catalogue" {...shared} />;
  }
  return <Link to="/ggaming/search" search={dest.search} {...shared} />;
});

/**
 * Featured carousel. One large slide at a time, auto-advancing until the user
 * interacts, with filter tabs, dot controls and banner arrows.
 */
export function FeaturedCarousel({
  slides,
  popularSlides = [],
}: {
  slides: FeaturedHeroSlide[];
  popularSlides?: FeaturedHeroSlide[];
}) {
  const [filter, setFilter] = useState<CarouselFilter>("featured");
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const timer = useRef<number | null>(null);

  const activeSlides = filter === "popular" && popularSlides.length > 0 ? popularSlides : slides;

  useEffect(() => {
    setIndex((current) => (activeSlides.length === 0 ? 0 : current % activeSlides.length));
  }, [activeSlides.length]);

  useEffect(() => {
    if (!auto || activeSlides.length < 2) return;
    timer.current = window.setInterval(() => setIndex((i) => (i + 1) % activeSlides.length), 6000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [auto, activeSlides.length]);

  const active = activeSlides[index];
  if (!active) return null;

  const go = (i: number) => {
    setAuto(false);
    setIndex((i + activeSlides.length) % activeSlides.length);
  };

  const step = (delta: number) => {
    setAuto(false);
    setIndex((current) => {
      const count = activeSlides.length;
      if (count === 0) return 0;
      return (current + delta + count) % count;
    });
  };

  const selectFilter = (next: CarouselFilter) => {
    setAuto(false);
    setFilter(next);
    setIndex(0);
  };

  const hasMeta =
    !HERO_SLIDES_WITHOUT_META.has(active.id) &&
    (Boolean(active.creator) ||
      active.players != null ||
      active.rating != null ||
      (active.questions != null && active.minutes != null));

  return (
    <div
      className="featured-carousel group/card game-surface overflow-hidden rounded-2xl"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        }
      }}
    >
      <CoverArt
        key={`${filter}-${active.id}`}
        art={active.art}
        ratio="fill"
        overlay="none"
        className="featured-carousel-media"
        fit="cover"
        objectPosition="center"
        imageSrc={active.imageSrc}
        imageAlt={active.imageAlt}
      />
      <div className="featured-carousel-scrim" />
      <HeroSlideLink
        key={`hit-${filter}-${active.id}`}
        slide={active}
        className="featured-carousel-hit"
        aria-label={`Play ${active.title}`}
      />

      <div className="featured-carousel-filters" role="tablist" aria-label="Banner categories">
        {FILTERS.map((option) => {
          const selected = option.id === filter;
          const disabled = option.id === "popular" && popularSlides.length === 0;
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={disabled}
              onClick={(event) => {
                event.stopPropagation();
                selectFilter(option.id);
              }}
              className={cn("featured-carousel-filter", selected && "is-active")}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {activeSlides.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={(event) => {
              event.stopPropagation();
              step(-1);
            }}
            className="featured-carousel-arrow featured-carousel-arrow--prev"
          >
            <ChevronLeft strokeWidth={2.2} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={(event) => {
              event.stopPropagation();
              step(1);
            }}
            className="featured-carousel-arrow featured-carousel-arrow--next"
          >
            <ChevronRight strokeWidth={2.2} aria-hidden />
          </button>
        </>
      ) : null}

      <div className="featured-carousel-copy">
        {active.difficulty ? <DifficultyBadge level={active.difficulty} /> : null}
        <h2 className="featured-carousel-title mt-3 text-2xl font-semibold tracking-tight md:text-3xl">
          {active.title}
        </h2>
        {hasMeta ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.75rem] text-white/80">
            {active.creator ? <span>by {active.creator}</span> : null}
            {active.players != null ? (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-white/90" strokeWidth={1.8} />
                {active.players.toLocaleString()} players
              </span>
            ) : null}
            {active.rating != null ? (
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-white" strokeWidth={1.8} fill="currentColor" />
                {active.rating.toFixed(1)}
              </span>
            ) : null}
            {active.questions != null && active.minutes != null ? (
              <span>
                {active.questions} questions · ~{active.minutes} min
              </span>
            ) : null}
          </div>
        ) : null}
        <GeoButton
          asChild
          variant="solid"
          size="lg"
          className={cn(hasMeta ? "mt-5" : "mt-4", "featured-carousel-play")}
        >
          <HeroSlideLink slide={active}>
            <Play className="h-4 w-4" strokeWidth={2.4} />
            Play now
          </HeroSlideLink>
        </GeoButton>
      </div>

      <div className="featured-carousel-dots">
        {activeSlides.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              go(i);
            }}
            aria-label={`Show ${slide.title}`}
            aria-current={i === index ? true : undefined}
            className={cn(
              "h-1.5 rounded-full transition-all motion-snap",
              i === index ? "w-8 bg-white" : "w-3 bg-white/45 hover:bg-white/70",
            )}
          />
        ))}
      </div>
    </div>
  );
}
