import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";

import { GameBackButton } from "@/features/play/components/GameBackButton";
import { PlayPageBackground } from "@/features/play/components/PlayPageBackground";
import { ActiveGameExitProvider } from "@/features/play/exit";
import { isGamingHubPath } from "@/features/play/lib/playBackNavigation";
import "@/features/play/components/play-page-light.css";

function GamingLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <ActiveGameExitProvider>
      <div id="gaming-page">
        <PlayPageBackground preset="geo" />
        {isGamingHubPath(pathname) || pathname.startsWith("/gaming/quiz/review") ? null : (
          <GameBackButton />
        )}
        <Outlet />
      </div>
    </ActiveGameExitProvider>
  );
}

export const Route = createFileRoute("/gaming")({
  component: GamingLayout,
});