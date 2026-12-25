import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";

import { GameBackButton } from "@/features/play/components/GameBackButton";
import { PlayPageBackground } from "@/features/play/components/PlayPageBackground";
import { ActiveGameExitProvider } from "@/features/play/exit";
import { isGgamingHubPath } from "@/features/play/lib/playBackNavigation";
import "@/features/play/components/play-page-light.css";

function GgamingLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <ActiveGameExitProvider>
      <div id="ggaming-page">
        <PlayPageBackground preset="geo" />
        {isGgamingHubPath(pathname) || pathname.startsWith("/ggaming/quiz/review") ? null : (
          <GameBackButton />
        )}
        <Outlet />
      </div>
    </ActiveGameExitProvider>
  );
}

export const Route = createFileRoute("/ggaming")({
  component: GgamingLayout,
});