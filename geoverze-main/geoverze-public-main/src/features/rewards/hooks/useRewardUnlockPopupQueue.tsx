import { useCallback, useEffect, useRef, useState } from "react";

import { RewardUnlockCongratulationsModal } from "@/features/rewards/components/RewardUnlockCongratulationsModal";
import type { RewardUnlockPopupPayload } from "@/features/rewards/components/RewardUnlockCongratulationsModal";
import { supabase } from "@/lib/supabase/client";
import { refreshProgression } from "@/lib/supabase/auth-sync";
import { useAuthStore } from "@/stores/authStore";

type PendingPopupRow = {
  event_id: string;
  reward_slug: string;
  reward_name: string;
  required_credits: number;
  credit_balance: number;
  created_at: string;
};

/** Loads pending unlock popups from Supabase and shows them one at a time. */
export function RewardUnlockPopupHost() {
  const userId = useAuthStore((s) => s.user?.id);
  const signedIn = useAuthStore((s) => s.status === "signed-in");
  const [queue, setQueue] = useState<RewardUnlockPopupPayload[]>([]);
  const [active, setActive] = useState<RewardUnlockPopupPayload | null>(null);
  const loadingRef = useRef(false);

  const pullPending = useCallback(async () => {
    if (!userId || !signedIn || loadingRef.current) return;
    loadingRef.current = true;
    try {
      const { data, error } = await (supabase as unknown as {
        rpc: (
          fn: string,
          args: object,
        ) => Promise<{ data: PendingPopupRow[] | null; error: { message: string } | null }>;
      }).rpc("list_pending_reward_unlock_popups", { p_limit: 10 });

      if (error) {
        console.error("list_pending_reward_unlock_popups", error.message);
        return;
      }

      const payloads = (data ?? []).map((row) => ({
        eventId: row.event_id,
        rewardSlug: row.reward_slug,
        rewardName: row.reward_name,
        requiredCredits: row.required_credits,
        creditBalance: row.credit_balance,
      }));

      setQueue((prev) => {
        const seen = new Set(prev.map((p) => p.eventId));
        if (active) seen.add(active.eventId);
        const merged = [...prev];
        for (const item of payloads) {
          if (!seen.has(item.eventId)) {
            merged.push(item);
            seen.add(item.eventId);
          }
        }
        return merged;
      });
    } finally {
      loadingRef.current = false;
    }
  }, [active, signedIn, userId]);

  useEffect(() => {
    if (!userId || !signedIn) {
      setQueue([]);
      setActive(null);
      return;
    }
    void pullPending();
    void refreshProgression(userId);
  }, [pullPending, signedIn, userId]);

  useEffect(() => {
    if (!userId || !signedIn) return;

    const channel = supabase
      .channel(`reward-unlock-popups-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "user_app_notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void pullPending();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [pullPending, signedIn, userId]);

  useEffect(() => {
    if (active || queue.length === 0) return;
    setActive(queue[0] ?? null);
    setQueue((prev) => prev.slice(1));
  }, [active, queue]);

  const acknowledge = useCallback(async () => {
    if (!active) return;
    const eventId = active.eventId;
    await (supabase as unknown as {
      rpc: (fn: string, args: object) => Promise<{ error: { message: string } | null }>;
    }).rpc("acknowledge_reward_unlock_popup", { p_event_id: eventId });
    setActive(null);
  }, [active]);

  const onContinue = useCallback(() => {
    void acknowledge();
  }, [acknowledge]);

  return (
    <RewardUnlockCongratulationsModal
      open={Boolean(active)}
      payload={active}
      onAcknowledge={() => void acknowledge()}
      onContinue={onContinue}
    />
  );
}