/**
 * Central guest vs authenticated account presentation layer.
 *
 * All UI that shows credits, XP, streaks, quiz stats or histories should read
 * from these hooks instead of placeholder modules or static demo arrays.
 */
import type { PlayerSnapshot } from "@/features/progression/data/player";
import { selectPlayer, useProgressionStore } from "@/stores/progressionStore";
import { selectIsSignedIn, selectUser, useAuthStore } from "@/stores/authStore";

import { GUEST_PLAYER_SNAPSHOT } from "./guestDefaults";

export type AccountAuthPhase = "auth_loading" | "guest" | "authenticated";

export type UseAccountDataResult = {
  phase: AccountAuthPhase;
  authenticated: boolean;
  guest: boolean;
  authLoading: boolean;
  userId: string | null;
  /** Live snapshot when signed in; canonical zeros when guest or auth loading. */
  player: PlayerSnapshot;
};

export function useAccountData(): UseAccountDataResult {
  const status = useAuthStore((s) => s.status);
  const signedIn = useAuthStore(selectIsSignedIn);
  const user = useAuthStore(selectUser);
  const livePlayer = useProgressionStore(selectPlayer);

  const authLoading = status === "unknown";
  const authenticated = signedIn;
  const guest = !authLoading && !signedIn;
  const phase: AccountAuthPhase = authLoading ? "auth_loading" : signedIn ? "authenticated" : "guest";

  const player =
    authenticated ? livePlayer : GUEST_PLAYER_SNAPSHOT;

  return {
    phase,
    authenticated,
    guest,
    authLoading,
    userId: user?.id ?? null,
    player,
  };
}

export function useAccountPlayer(): PlayerSnapshot {
  return useAccountData().player;
}

export function useAccountCredits(): number {
  return useAccountData().player.credits;
}

export function useAccountXp(): number {
  return useAccountData().player.xp;
}