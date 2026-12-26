/** Customer-facing storefront prefix. */
export const GSTORE_STOREFRONT_PREFIX = "/gstore";

/** Retired public prefix — must 308 to /gstore. */
export const GEOSTORE_LEGACY_PREFIX = "/geostore";

export const GSTORE_PUBLIC_ORIGIN = "https://gvrze.com";

/**
 * Rewrite a pathname that starts with /geostore to /gstore.
 * Does not touch /glibrary, /assets/geostore, or other substrings.
 */
export function rewriteLegacyGeostorePathname(pathname: string): string {
  if (pathname === "/geostore" || pathname === "/geostore/") {
    return "/gstore";
  }
  if (pathname.startsWith("/geostore/")) {
    return `/gstore/${pathname.slice("/geostore/".length)}`;
  }
  return pathname;
}

export function isLegacyGeostorePathname(pathname: string): boolean {
  return pathname === "/geostore" || pathname === "/geostore/" || pathname.startsWith("/geostore/");
}

/** Location (path + query + hash) for a 308 Location header. */
export function rewriteLegacyGeostoreLocation(input: {
  pathname: string;
  search?: string;
  hash?: string;
}): string {
  const pathname = rewriteLegacyGeostorePathname(input.pathname);
  const search = input.search ?? "";
  const hash = input.hash ?? "";
  return `${pathname}${search}${hash}`;
}

/** Canonical storefront URL (no trailing slash except origin). */
export function gstoreAbsoluteUrl(pathname: string): string {
  const trimmed = pathname.trim() || "/gstore";
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const normalized = withSlash === "/gstore/" ? "/gstore" : withSlash.replace(/\/+$/, "") || "/";
  return `${GSTORE_PUBLIC_ORIGIN}${normalized}`;
}

export function gstoreHeadExtras(pathname: string, options?: { noindex?: boolean }) {
  const url = gstoreAbsoluteUrl(pathname);
  return {
    meta: [
      { property: "og:url" as const, content: url },
      ...(options?.noindex
        ? [{ name: "robots" as const, content: "noindex, nofollow" }]
        : []),
    ],
    links: [{ rel: "canonical" as const, href: url }],
  };
}
