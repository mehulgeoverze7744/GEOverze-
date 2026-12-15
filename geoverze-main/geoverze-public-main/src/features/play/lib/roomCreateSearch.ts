/** Shared `category` search param for PvP / multiplayer room creation routes. */
export function parseRoomCreateCategorySearch(search: Record<string, unknown>) {
  const raw = search["category"];
  return {
    category: typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : undefined,
  };
}