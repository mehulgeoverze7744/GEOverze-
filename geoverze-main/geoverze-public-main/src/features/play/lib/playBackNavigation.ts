/**
 * Fallback destinations for the persistent play/quiz back control.
 * Used when there is no in-play history to restore (direct URL, refresh).
 * Never returns the marketing homepage.
 */

export type PlayBackTarget =
  | { to: "/ggaming" }
  | { to: "/ggaming/search"; search: { category: string; q: undefined; difficulty: undefined } }
  | { to: "/ggaming/quiz"; search: { quiz: string; category?: string } }
  | { to: "/ggaming/pvp" }
  | { to: "/ggaming/pvp/create"; search: { category: string } }
  | { to: "/ggaming/multiplayer" }
  | { to: "/ggaming/multiplayer/create"; search: { category: string } }
  | { to: "/ggaming/draw-guess" }
  | { to: "/ggaming/geosus" }
  | { to: "/ggaming/tournaments" }
  | { to: "/ggaming/collections" }
  | { to: "/ggaming/history" };

function quizIdFromSearch(search: Record<string, unknown>): string | undefined {
  const quiz = search["quiz"];
  return typeof quiz === "string" && quiz.length > 0 ? quiz : undefined;
}

export function isGgamingHubPath(pathname: string): boolean {
  return pathname === "/ggaming" || pathname === "/ggaming/";
}

/** @deprecated Use isGgamingHubPath */
export const isPlayHubPath = isGgamingHubPath;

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

  if (pathname.startsWith("/ggaming/quiz/")) {
    if (category) {
      return { to: "/ggaming/search", search: { category, q: undefined, difficulty: undefined } };
    }
    if (quiz) return { to: "/ggaming/quiz", search: { quiz, category } };
  }
  if (pathname.startsWith("/ggaming/pvp/")) {
    if (category) return { to: "/ggaming/pvp/create", search: { category } };
    return { to: "/ggaming/pvp" };
  }
  if (pathname.startsWith("/ggaming/multiplayer/")) {
    if (category) return { to: "/ggaming/multiplayer/create", search: { category } };
    return { to: "/ggaming/multiplayer" };
  }
  if (pathname.startsWith("/ggaming/draw-guess/")) return { to: "/ggaming/draw-guess" };
  if (pathname.startsWith("/ggaming/geosus/")) return { to: "/ggaming/geosus" };
  if (pathname.startsWith("/ggaming/imposter/")) return { to: "/ggaming/geosus" };
  if (pathname.startsWith("/ggaming/tournaments/")) return { to: "/ggaming/tournaments" };
  if (pathname.startsWith("/ggaming/collections/")) return { to: "/ggaming/collections" };
  if (pathname.startsWith("/ggaming/history/")) return { to: "/ggaming/history" };

  return { to: "/ggaming" };
}
