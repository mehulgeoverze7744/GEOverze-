import { createFileRoute, Outlet } from "@tanstack/react-router";

/** Legacy layout shell — child routes redirect to /geolibrary*. */
export const Route = createFileRoute("/geolibrary")({
  component: () => <Outlet />,
});