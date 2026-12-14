/** Authoritative store credit balance from user_progression. */
import { useAccountData } from "@/lib/account/useAccountData";

export type StoreCreditsState = {
  /** Whole credits when signed in; null when logged out or auth is still resolving. */
  balance: number | null;
  signedIn: boolean;
  authReady: boolean;
};

export function useStoreCredits(): number | null {
  return useStoreCreditsState().balance;
}

/** Balance plus auth semantics for UI that needs loading/logged-out handling. */
export function useStoreCreditsState(): StoreCreditsState {
  const { authenticated, authLoading, player } = useAccountData();

  return {
    balance: authenticated ? player.credits : null,
    signedIn: authenticated,
    authReady: !authLoading,
  };
}
