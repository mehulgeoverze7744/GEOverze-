import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/geosus")({
  component: () => <Outlet />,
});