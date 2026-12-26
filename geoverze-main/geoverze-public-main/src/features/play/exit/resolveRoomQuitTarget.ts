import { resolvePlayExitTarget, type PlayExitMode, type PlayExitTarget } from "./playExitOrigin.ts";

/** Where to send the player after leaving a PvP or multiplayer room session. */
export function resolveRoomQuitTarget(input: {
  mode: PlayExitMode;
  categoryId?: string | null;
  /** Default hub — category create is only used when explicitly requested. */
  destination?: "hub" | "category";
}): PlayExitTarget {
  if (input.destination === "category") {
    return resolvePlayExitTarget({ mode: input.mode, categoryId: input.categoryId });
  }
  if (input.mode === "pvp") return { to: "/ggaming/pvp" };
  if (input.mode === "multiplayer") return { to: "/ggaming/multiplayer" };
  return resolvePlayExitTarget({ mode: input.mode, categoryId: input.categoryId });
}
