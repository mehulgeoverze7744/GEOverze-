import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/draw-guess")({
  component: () => <Outlet />,
});
