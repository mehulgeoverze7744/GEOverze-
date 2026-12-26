import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming/quiz")({
  component: () => <Outlet />,
});
