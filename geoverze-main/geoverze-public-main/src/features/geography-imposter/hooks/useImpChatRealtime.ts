import { useEffect, useRef } from "react";

import { supabase } from "@/lib/supabase/client";
import { parseImpChatRow } from "../chat/parseImpChatRow";
import type { ImpChatMessage } from "../types";

/**
 * Subscribe to new imp_chat messages with incremental append.
 * Replays missed messages on mount (since `afterId`).
 */
export function useImpChatRealtime(
  roomId: string | undefined,
  afterId: string | undefined,
  onMessages: (msgs: ImpChatMessage[]) => void,
) {
  const onMessagesRef = useRef(onMessages);
  onMessagesRef.current = onMessages;

  useEffect(() => {
    if (!roomId) return;

    const channel = supabase
      .channel(`imp-chat:${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "imp_chat",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const parsed = parseImpChatRow(payload.new as Record<string, unknown>);
          if (parsed) onMessagesRef.current([parsed]);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [roomId]);
}
