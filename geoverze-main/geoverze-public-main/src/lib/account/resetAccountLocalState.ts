import type { QueryClient } from "@tanstack/react-query";

import { useProgressionStore } from "@/stores/progressionStore";

import { invalidateAccountQueries } from "./invalidateAccountQueries";

/** In-memory guest demo reset — does not touch Supabase. */
export function resetAccountLocalState(queryClient?: QueryClient | null) {
  useProgressionStore.getState().reset();
  invalidateAccountQueries(queryClient ?? null);
}