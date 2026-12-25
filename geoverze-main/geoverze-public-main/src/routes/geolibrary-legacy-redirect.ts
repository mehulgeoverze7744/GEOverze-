import { redirect } from "@tanstack/react-router";

import { legacyGeolibraryToGlibrary } from "@/features/library/lib/library-paths";

/** Preserve query + hash when moving /geolibrary* → /geolibrary*. */
export function redirectGeolibraryToGlibrary(location: {
  pathname: string;
  search: unknown;
  hash: string;
}) {
  throw redirect({
    to: legacyGeolibraryToGlibrary(location.pathname),
    search: location.search as Record<string, unknown>,
    hash: location.hash,
    replace: true,
  });
}