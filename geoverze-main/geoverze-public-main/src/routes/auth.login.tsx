import { createFileRoute } from "@tanstack/react-router";

import { LoginPage } from "@/features/auth/pages/LoginPage";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/auth/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () =>
    buildPageHead({
      title: "Sign In — GVRZE",
      description: "Sign in to GVRZE to continue your progress across the geography universe.",
      pathname: "/auth/login",
      robots: "noindex, nofollow",
    }),
  component: LoginRoute,
});

function LoginRoute() {
  const { redirect } = Route.useSearch();
  return <LoginPage {...(redirect ? { redirect } : {})} />;
}
