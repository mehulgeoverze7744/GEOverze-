import { createFileRoute } from "@tanstack/react-router";

import { LegalPageView } from "@/features/legal/components/LegalPageView";
import { termsSections } from "@/features/legal/content/terms";
import { legalHead } from "@/features/legal/legal-head";

const title = "Terms of Service";
const description =
  "Terms for accounts, quizzes, memberships, credits, Gstore, and community use on gvrze.com.";

export const Route = createFileRoute("/terms-of-service")({
  head: () => legalHead(title, description, "/terms-of-service"),
  component: TermsOfServicePage,
});

function TermsOfServicePage() {
  return (
    <LegalPageView
      path="/terms-of-service"
      title={title}
      description="Rules for accounts, play, the library, community, credits, paid memberships, and Gstore."
      sections={termsSections}
    />
  );
}
