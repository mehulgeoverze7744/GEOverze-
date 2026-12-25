import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/multiplayer")({
  component: () => <Outlet />,
});
