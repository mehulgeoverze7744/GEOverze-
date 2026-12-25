import { useEffect } from "react";

const PRESENCE_INTERVAL_MS = 8_000;

/**
 * Heartbeat for PvP / Multiplayer rooms. Failures are swallowed so a missing
 * RPC (migration not applied yet) never blocks gameplay.
 */
export function useRoomPresence(
  roomId: string | undefined,
  touch: ((id: string) => Promise<void>) | undefined,
  enabled: boolean,
) {
  useEffect(() => {
    if (!roomId || !touch || !enabled) return;

    let cancelled = false;

    const beat = () => {
      if (cancelled) return;
      void touch(roomId).catch(() => undefined);
    };

    beat();
    const timer = window.setInterval(beat, PRESENCE_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") beat();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", beat);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", beat);
    };
  }, [enabled, roomId, touch]);
}
