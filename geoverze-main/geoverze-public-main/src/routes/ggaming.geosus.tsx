import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/ggaming/geosus")({
  component: () => <Outlet />,
});