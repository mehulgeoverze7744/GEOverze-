/** Canonical Ggaming section URL prefix (formerly Let's Play /play). */
export const GGAMING_STOREFRONT_PREFIX = "/ggaming";

/** Legacy public prefix — permanent 308 to /ggaming. */
export const PLAY_LEGACY_PREFIX = "/play";

export function rewriteLegacyPlayPathname(pathname: string): string {
  if (pathname === "/play" || pathname === "/play/") {
    return "/ggaming";
  }
  if (pathname.startsWith("/play/")) {
    return `/ggaming/${pathname.slice("/play/".length)}`;
  }
  return pathname;
}

export function isLegacyPlayPathname(pathname: string): boolean {
  return pathname === "/play" || pathname === "/play/" || pathname.startsWith("/play/");
}

export function isGgamingPathname(pathname: string): boolean {
  return pathname === "/ggaming" || pathname === "/ggaming/" || pathname.startsWith("/ggaming/");
}

/** Location (path + query + hash) for a 308 Location header. */
export function rewriteLegacyPlayLocation(input: {
  pathname: string;
  search?: string;
  hash?: string;
}): string {
  const pathname = rewriteLegacyPlayPathname(input.pathname);
  const search = input.search ?? "";
  const hash = input.hash ?? "";
  return `${pathname}${search}${hash}`;
}

export const GGAMING_HUB_ROUTE = "/ggaming" as const;