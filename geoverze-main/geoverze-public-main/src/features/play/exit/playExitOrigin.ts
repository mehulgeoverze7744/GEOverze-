export type PlayExitMode = "solo" | "pvp" | "multiplayer";

export type PlayExitOrigin = {
  categoryId: string;
  mode: PlayExitMode;
};

export type PlayExitTarget =
  | { to: "/ggaming/search"; search: { category: string; q: undefined; difficulty: undefined } }
  | { to: "/ggaming/pvp/create"; search: { category: string } }
  | { to: "/ggaming/multiplayer/create"; search: { category: string } }
  | { to: "/ggaming/pvp" }
  | { to: "/ggaming/multiplayer" }
  | { to: "/ggaming" };

const ORIGIN_KEY = "gvrze.play.exitOrigin";

function sessionStore(): Storage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function parsePlayCategoryParam(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function rememberPlayExitOrigin(origin: PlayExitOrigin): void {
  if (!origin.categoryId.trim()) return;
  const storage = sessionStore();
  if (!storage) return;
  try {
    storage.setItem(ORIGIN_KEY, JSON.stringify(origin));
  } catch {
    // private mode
  }
}

export function loadPlayExitOrigin(): PlayExitOrigin | null {
  const storage = sessionStore();
  if (!storage) return null;
  try {
    const raw = storage.getItem(ORIGIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayExitOrigin;
    if (!parsed?.categoryId || !parsed.mode) return null;
    if (parsed.mode !== "solo" && parsed.mode !== "pvp" && parsed.mode !== "multiplayer") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPlayExitOrigin(): void {
  const storage = sessionStore();
  if (!storage) return;
  try {
    storage.removeItem(ORIGIN_KEY);
  } catch {
    // private mode
  }
}

/** First known category wins: URL, remembered origin, then the quiz's own category. */
export function resolvePlayExitCategory(input: {
  searchCategory?: string | null;
  quizCategoryId?: string | null;
  mode: PlayExitMode;
}): string | undefined {
  const fromSearch = parsePlayCategoryParam(input.searchCategory);
  if (fromSearch) return fromSearch;

  const remembered = loadPlayExitOrigin();
  if (remembered && remembered.mode === input.mode && remembered.categoryId.trim()) {
    return remembered.categoryId;
  }

  return parsePlayCategoryParam(input.quizCategoryId);
}

export function resolvePlayExitTarget(input: {
  mode: PlayExitMode;
  categoryId?: string | null;
}): PlayExitTarget {
  const categoryId = parsePlayCategoryParam(input.categoryId);
  if (categoryId) {
    if (input.mode === "pvp") return { to: "/ggaming/pvp/create", search: { category: categoryId } };
    if (input.mode === "multiplayer") {
      return { to: "/ggaming/multiplayer/create", search: { category: categoryId } };
    }
    return { to: "/ggaming/search", search: { category: categoryId, q: undefined, difficulty: undefined } };
  }
  if (input.mode === "pvp") return { to: "/ggaming/pvp" };
  if (input.mode === "multiplayer") return { to: "/ggaming/multiplayer" };
  return { to: "/ggaming" };
}

export function parseQuizPlaySearch(search: Record<string, unknown>) {
  return {
    quiz: typeof search["quiz"] === "string" && search["quiz"].length > 0 ? search["quiz"] : undefined,
    category: parsePlayCategoryParam(search["category"]),
  };
}

export function parseRoomPlaySearch(search: Record<string, unknown>) {
  return {
    room: typeof search["room"] === "string" ? search["room"] : undefined,
    code: typeof search["code"] === "string" ? search["code"] : undefined,
    category: parsePlayCategoryParam(search["category"]),
  };
}

export function isPlayExitDestination(pathname: string): boolean {
  return (
    pathname === "/ggaming/search" ||
    pathname === "/ggaming/pvp/create" ||
    pathname === "/ggaming/multiplayer/create" ||
    pathname === "/ggaming/pvp" ||
    pathname === "/ggaming/multiplayer" ||
    pathname === "/ggaming" ||
    pathname === "/ggaming/"
  );
}
