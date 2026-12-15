import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/play/geosus")({
  component: () => <Outlet />,
});