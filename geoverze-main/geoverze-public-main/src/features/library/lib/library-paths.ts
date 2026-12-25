/** Canonical public Glibrary URL prefix (rebrand from /geolibrary). */
export const GLIBRARY_BASE = "/glibrary" as const;

/** Legacy prefix — kept for redirects and bookmarks. */
export const LEGACY_GEOLIBRARY_BASE = "/geolibrary" as const;

export function glibraryTo(pathAfterBase = ""): typeof GLIBRARY_BASE | `${typeof GLIBRARY_BASE}${string}` {
  if (!pathAfterBase || pathAfterBase === "/") return GLIBRARY_BASE;
  const normalized = pathAfterBase.startsWith("/") ? pathAfterBase : `/${pathAfterBase}`;
  return `${GLIBRARY_BASE}${normalized}` as `${typeof GLIBRARY_BASE}${string}`;
}

/** Map a legacy /geolibrary pathname to the matching /glibrary pathname. */
export function legacyGeolibraryToGlibrary(pathname: string): string {
  if (!pathname.startsWith(LEGACY_GEOLIBRARY_BASE)) return GLIBRARY_BASE;
  const rest = pathname.slice(LEGACY_GEOLIBRARY_BASE.length);
  if (rest === "" || rest === "/") return GLIBRARY_BASE;
  return `${GLIBRARY_BASE}${rest}`;
}