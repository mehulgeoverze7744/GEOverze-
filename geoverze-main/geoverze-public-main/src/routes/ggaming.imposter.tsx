import { Outlet, createFileRoute } from "@tanstack/react-router";

/** Legacy segment — child routes redirect to /play/geosus. */
export const Route = createFileRoute("/ggaming/imposter")({
  component: () => <Outlet />,
});