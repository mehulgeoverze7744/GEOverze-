/** Canonical Gaming section URL prefix (formerly Ggaming /ggaming, Let's Play /play). */
export const GAMING_STOREFRONT_PREFIX = "/gaming";

/** Legacy public prefix — permanent 308 to /gaming. */
export const GGAMING_LEGACY_PREFIX = "/ggaming";

/** Older legacy prefix — permanent 308 to /gaming. */
export const PLAY_LEGACY_PREFIX = "/play";

export function rewriteLegacyPlayPathname(pathname: string): string {
  if (pathname === "/play" || pathname === "/play/") {
    return GAMING_STOREFRONT_PREFIX;
  }
  if (pathname.startsWith("/play/")) {
    return `${GAMING_STOREFRONT_PREFIX}/${pathname.slice("/play/".length)}`;
  }
  return pathname;
}

export function rewriteLegacyGgamingPathname(pathname: string): string {
  if (pathname === GGAMING_LEGACY_PREFIX || pathname === `${GGAMING_LEGACY_PREFIX}/`) {
    return GAMING_STOREFRONT_PREFIX;
  }
  if (pathname.startsWith(`${GGAMING_LEGACY_PREFIX}/`)) {
    return `${GAMING_STOREFRONT_PREFIX}/${pathname.slice(`${GGAMING_LEGACY_PREFIX}/`.length)}`;
  }
  return pathname;
}

/** Chain /play and /ggaming legacy paths to /gaming. */
export function rewriteToGamingPathname(pathname: string): string {
  return rewriteLegacyGgamingPathname(rewriteLegacyPlayPathname(pathname));
}

export function isLegacyPlayPathname(pathname: string): boolean {
  return pathname === "/play" || pathname === "/play/" || pathname.startsWith("/play/");
}

export function isLegacyGgamingPathname(pathname: string): boolean {
  return (
    pathname === GGAMING_LEGACY_PREFIX ||
    pathname === `${GGAMING_LEGACY_PREFIX}/` ||
    pathname.startsWith(`${GGAMING_LEGACY_PREFIX}/`)
  );
}

export function isGamingPathname(pathname: string): boolean {
  return (
    pathname === GAMING_STOREFRONT_PREFIX ||
    pathname === `${GAMING_STOREFRONT_PREFIX}/` ||
    pathname.startsWith(`${GAMING_STOREFRONT_PREFIX}/`)
  );
}

/** Location (path + query + hash) for a 308 Location header. */
export function rewriteLegacyPlayLocation(input: {
  pathname: string;
  search?: string;
  hash?: string;
}): string {
  const pathname = rewriteToGamingPathname(input.pathname);
  const search = input.search ?? "";
  const hash = input.hash ?? "";
  return `${pathname}${search}${hash}`;
}

export function rewriteLegacyGgamingLocation(input: {
  pathname: string;
  search?: string;
  hash?: string;
}): string {
  return rewriteLegacyPlayLocation(input);
}

export const GAMING_HUB_ROUTE = GAMING_STOREFRONT_PREFIX;

/** @deprecated */
export const GGAMING_HUB_ROUTE = GAMING_HUB_ROUTE;
/** @deprecated */
export const GGAMING_STOREFRONT_PREFIX = GAMING_STOREFRONT_PREFIX;
