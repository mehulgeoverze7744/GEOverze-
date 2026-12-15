import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";

import { GameBackButton } from "@/features/play/components/GameBackButton";
import { PlayPageBackground } from "@/features/play/components/PlayPageBackground";
import { ActiveGameExitProvider } from "@/features/play/exit";
import { isPlayHubPath } from "@/features/play/lib/playBackNavigation";
import "@/features/play/components/play-page-light.css";

function PlayLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <ActiveGameExitProvider>
      <div id="lets-play-page">
        <PlayPageBackground preset="geo" />
        {isPlayHubPath(pathname) || pathname.startsWith("/play/quiz/review") ? null : (
          <GameBackButton />
        )}
        <Outlet />
      </div>
    </ActiveGameExitProvider>
  );
}

export const Route = createFileRoute("/play")({
  component: PlayLayout,
});
