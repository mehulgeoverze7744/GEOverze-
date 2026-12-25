import { createFileRoute } from "@tanstack/react-router";

import { LibraryBookmarksScreen } from "@/features/library";

export const Route = createFileRoute("/glibrary/bookmarks")({
  head: () => ({
    meta: [
      { title: "Saved reading — Glibrary" },
      {
        name: "description",
        content:
          "Every Glibrary entry you bookmarked, in one place — filter by category and pick up where you stopped reading.",
      },
      { property: "og:title", content: "Saved reading — Glibrary" },
      {
        property: "og:description",
        content: "Your bookmarked Glibrary entries and unfinished reading.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://gvrze.com/glibrary/bookmarks" },
    ],
    links: [{ rel: "canonical", href: "https://gvrze.com/glibrary/bookmarks" }],
  }),
  component: LibraryBookmarksScreen,
});
