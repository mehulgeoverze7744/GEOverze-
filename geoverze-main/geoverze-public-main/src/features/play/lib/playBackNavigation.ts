/**
 * Fallback destinations for the persistent play/quiz back control.
 * Used when there is no in-play history to restore (direct URL, refresh).
 * Never returns the marketing homepage.
 */

export type PlayBackTarget =
  | { to: "/play" }
  | { to: "/play/search"; search: { category: string; q: undefined; difficulty: undefined } }
  | { to: "/play/quiz"; search: { quiz: string; category?: string } }
  | { to: "/play/pvp" }
  | { to: "/play/pvp/create"; search: { category: string } }
  | { to: "/play/multiplayer" }
  | { to: "/play/multiplayer/create"; search: { category: string } }
  | { to: "/play/draw-guess" }
  | { to: "/play/geosus" }
  | { to: "/play/tournaments" }
  | { to: "/play/collections" }
  | { to: "/play/history" };

function quizIdFromSearch(search: Record<string, unknown>): string | undefined {
  const quiz = search["quiz"];
  return typeof quiz === "string" && quiz.length > 0 ? quiz : undefined;
}

export function isPlayHubPath(pathname: string): boolean {
  return pathname === "/play" || pathname === "/play/";
}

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

  if (pathname.startsWith("/play/quiz/")) {
    if (category) {
      return { to: "/play/search", search: { category, q: undefined, difficulty: undefined } };
    }
    if (quiz) return { to: "/play/quiz", search: { quiz, category } };
  }
  if (pathname.startsWith("/play/pvp/")) {
    if (category) return { to: "/play/pvp/create", search: { category } };
    return { to: "/play/pvp" };
  }
  if (pathname.startsWith("/play/multiplayer/")) {
    if (category) return { to: "/play/multiplayer/create", search: { category } };
    return { to: "/play/multiplayer" };
  }
  if (pathname.startsWith("/play/draw-guess/")) return { to: "/play/draw-guess" };
  if (pathname.startsWith("/play/geosus/")) return { to: "/play/geosus" };
  if (pathname.startsWith("/play/imposter/")) return { to: "/play/geosus" };
  if (pathname.startsWith("/play/tournaments/")) return { to: "/play/tournaments" };
  if (pathname.startsWith("/play/collections/")) return { to: "/play/collections" };
  if (pathname.startsWith("/play/history/")) return { to: "/play/history" };

  return { to: "/play" };
}
