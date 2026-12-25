import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Glibrary — GVRZE Admin" },
      {
        name: "description",
        content: "Editorial workflow for Glibrary articles and explainers.",
      },
      { property: "og:title", content: "Glibrary — GVRZE Admin" },
      {
        property: "og:description",
        content: "Editorial workflow for Glibrary articles and explainers.",
      },
    ],
  }),
  component: () => <Outlet />,
});
