import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

import type { LibrarySegmentId } from "../data/taxonomy";

/** Geography / Fashion switcher — keeps both Library segments independently reachable. */
export function LibrarySegmentNav({
  active,
  tone = "on-light",
}: {
  active: LibrarySegmentId;
  tone?: "on-light" | "on-dark";
}) {
  return (
    <nav
      aria-label="Library segments"
      className={cn("library-segment-nav", tone === "on-dark" && "library-segment-nav--on-dark")}
    >
      <Link
        to="/geolibrary"
        className={cn("library-segment-nav__link", active === "geography" && "is-active")}
        aria-current={active === "geography" ? "page" : undefined}
      >
        Geography
      </Link>
      <Link
        to="/geolibrary/fashion"
        className={cn("library-segment-nav__link", active === "fashion" && "is-active")}
        aria-current={active === "fashion" ? "page" : undefined}
      >
        Fashion
      </Link>
    </nav>
  );
}
