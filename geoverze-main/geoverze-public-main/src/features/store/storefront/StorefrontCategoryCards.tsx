import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { categoryLabel, isComingSoonCategory, type StoreCategoryId } from "../data/taxonomy";
import { SF_ASSETS } from "./storefront-assets";

const LABEL =
  "sf-category-card__label text-[clamp(1.25rem,2vw,1.75rem)] font-bold leading-tight text-white";

/** Title-case shop-by-category headlines (not all-caps). */
const TITLE_CASE_LABEL = cn(LABEL, "sf-category-card__label--title-case normal-case tracking-tight");

function CategoryCard({
  id,
  name,
  className,
  children,
}: {
  id: StoreCategoryId;
  name: string;
  className?: string;
  children: (soon: boolean) => ReactNode;
}) {
  const soon = isComingSoonCategory(id);
  const classes = cn(
    "sf-category-card group/cat relative block aspect-[438/347] overflow-hidden rounded-[11px] bg-[#1a1a1a]",
    className,
  );

  if (soon) {
    return (
      <div className={classes} role="group" aria-label={`${name}, coming soon`}>
        {children(true)}
      </div>
    );
  }

  return (
    <Link to="/gstore/category/$slug" params={{ slug: id }} aria-label={name} className={classes}>
      {children(false)}
    </Link>
  );
}

/** The three GStore shop-by-category tiles. */
export function StorefrontCategoryCards({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-[10px] sm:grid-cols-2 lg:grid-cols-3", className)}>
      <CategoryCard id="tshirts" name={categoryLabel("tshirts")}>
        {() => (
          <>
            <span className="tees-banner relative absolute inset-0 overflow-hidden rounded-[inherit]">
              <img
                src={SF_ASSETS.categoryTees.src}
                width={SF_ASSETS.categoryTees.width}
                height={SF_ASSETS.categoryTees.height}
                alt="GVRZE IGNITE T-shirt in Midnight Black — back view with orange 3D mesh artwork"
                loading="lazy"
                decoding="async"
                className="block h-full w-full object-cover object-[center_38%] transition-transform duration-500 ease-out group-hover/cat:scale-[1.03] motion-reduce:transition-none"
              />
            </span>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/55 via-black/20 to-transparent"
            />
            <span className="sf-category-card__label-wrap pointer-events-none absolute inset-0 z-[1]">
              <span className={cn(LABEL, "absolute bottom-[9.8%] left-[8%]")}>
                {categoryLabel("tshirts")}
              </span>
            </span>
          </>
        )}
      </CategoryCard>

      <CategoryCard id="hoodies" name="Hoodies and sweatshirt">
        {() => (
          <>
            <img
              src={SF_ASSETS.categoryHoodies.src}
              width={SF_ASSETS.categoryHoodies.width}
              height={SF_ASSETS.categoryHoodies.height}
              alt="Model in a cream GVRZE hoodie against a grey studio backdrop"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full -translate-y-[3.6%] scale-[1.098] object-cover transition-transform duration-500 ease-out group-hover/cat:scale-[1.13] motion-reduce:transition-none"
            />
            <span className="sf-category-card__label-wrap pointer-events-none absolute inset-0 z-[1]">
              <span className={cn(TITLE_CASE_LABEL, "absolute bottom-[8.9%] left-[9%] max-w-[88%]")}>
                Hoodies and sweatshirt
              </span>
            </span>
          </>
        )}
      </CategoryCard>

      <CategoryCard
        id="accessories"
        name="Accessories"
        className="sf-category-card--accessories sm:col-span-2 sm:aspect-[876/347] lg:col-span-1 lg:aspect-[438/347]"
      >
        {() => (
          <>
            <img
              src={SF_ASSETS.categoryAccessories.src}
              width={SF_ASSETS.categoryAccessories.width}
              height={SF_ASSETS.categoryAccessories.height}
              alt="GVRZE sticker collections arranged on the Accessories category card"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover/cat:scale-[1.03] motion-reduce:transition-none"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/55 via-black/20 to-transparent"
            />
            <span className="sf-category-card__label-wrap pointer-events-none absolute inset-0 z-[1]">
              <span className={cn(TITLE_CASE_LABEL, "absolute bottom-[9.8%] left-[8%]")}>
                Accessories
              </span>
            </span>
          </>
        )}
      </CategoryCard>
    </div>
  );
}
