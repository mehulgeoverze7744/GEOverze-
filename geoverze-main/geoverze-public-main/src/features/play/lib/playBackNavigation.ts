/**
 * Fallback destinations for the persistent play/quiz back control.
 * Used when there is no in-play history to restore (direct URL, refresh).
 * Never returns the marketing homepage.
 */

export type PlayBackTarget =
  | { to: "/gaming" }
  | { to: "/gaming/search"; search: { category: string; q: undefined; difficulty: undefined } }
  | { to: "/gaming/quiz"; search: { quiz: string; category?: string } }
  | { to: "/gaming/pvp" }
  | { to: "/gaming/pvp/create"; search: { category: string } }
  | { to: "/gaming/multiplayer" }
  | { to: "/gaming/multiplayer/create"; search: { category: string } }
  | { to: "/gaming/draw-guess" }
  | { to: "/gaming/geosus" }
  | { to: "/gaming/tournaments" }
  | { to: "/gaming/collections" }
  | { to: "/gaming/history" };

function quizIdFromSearch(search: Record<string, unknown>): string | undefined {
  const quiz = search["quiz"];
  return typeof quiz === "string" && quiz.length > 0 ? quiz : undefined;
}

export function isGamingHubPath(pathname: string): boolean {
  return pathname === "/gaming" || pathname === "/gaming/";
}

/** @deprecated Use isGamingHubPath */
export const isPlayHubPath = isGamingHubPath;

function categoryFromSearch(search: Record<string, unknown>): string | undefined {
  const raw = search["category"];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Parent listing / hub for a gameplay URL when history cannot be used. */
export function playBackFallback(
  pathname: string,
  search: Record<string, unknown> = {},
): PlayBackTarget {
  const quiz = quizIdFromSearch(search);
  const category = categoryFromSearch(search);

  if (pathname.startsWith("/gaming/quiz/")) {
    if (category) {
      return { to: "/gaming/search", search: { category, q: undefined, difficulty: undefined } };
    }
    if (quiz) return { to: "/gaming/quiz", search: { quiz, category } };
  }
  if (pathname.startsWith("/gaming/pvp/")) {
    if (category) return { to: "/gaming/pvp/create", search: { category } };
    return { to: "/gaming/pvp" };
  }
  if (pathname.startsWith("/gaming/multiplayer/")) {
    if (category) return { to: "/gaming/multiplayer/create", search: { category } };
    return { to: "/gaming/multiplayer" };
  }
  if (pathname.startsWith("/gaming/draw-guess/")) return { to: "/gaming/draw-guess" };
  if (pathname.startsWith("/gaming/geosus/")) return { to: "/gaming/geosus" };
  if (pathname.startsWith("/gaming/imposter/")) return { to: "/gaming/geosus" };
  if (pathname.startsWith("/gaming/tournaments/")) return { to: "/gaming/tournaments" };
  if (pathname.startsWith("/gaming/collections/")) return { to: "/gaming/collections" };
  if (pathname.startsWith("/gaming/history/")) return { to: "/gaming/history" };

  return { to: "/gaming" };
}
