import { useCallback } from "react";

import { useGameExitGuard } from "./ActiveGameExitProvider";

/** Registers quit confirmation for multiplayer room sessions (lobby + match). */
export function useRoomSessionExitGuard(options: {
  when: boolean;
  onLeaveRoom: () => void | Promise<void>;
  handlesNavigation?: boolean;
}) {
  const onQuit = useCallback(async () => {
    await options.onLeaveRoom();
  }, [options.onLeaveRoom]);

  useGameExitGuard({
    when: options.when,
    onQuit,
    handlesNavigation: options.handlesNavigation,
  });
}