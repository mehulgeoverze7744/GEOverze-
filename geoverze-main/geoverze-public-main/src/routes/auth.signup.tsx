import { createFileRoute } from "@tanstack/react-router";

import { SignupPage } from "@/features/auth/pages/SignupPage";
import { buildSectionPageHead } from "@/lib/seo";

export const Route = createFileRoute("/auth/signup")({
  head: () => buildSectionPageHead("createAccount"),
  component: SignupPage,
});
