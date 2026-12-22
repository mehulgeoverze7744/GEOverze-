import { PageShell } from "@/components/layout/PageShell";
import { AnimatedSection, PageHeader, SectionContainer } from "@/components/shared";
import { InfoPageShell } from "@/features/legal/components/InfoPageShell";

import { companyLeadership } from "@/config/site";

function LeadershipProfileCard({ role, name }: { role: string; name: string }) {
  return (
    <div className="gvrze-info-note flex h-full flex-col rounded-[1.25rem] p-6 sm:p-8">
      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-foreground/45">
        {role}
      </p>
      <p className="mt-3 text-lg font-semibold tracking-tight text-foreground sm:text-xl">{name}</p>
    </div>
  );
}

/** About page. */
export function AboutPage() {
  return (
    <InfoPageShell>
      <PageShell>
        <PageHeader
          eyebrow="About Us"
          title="A universe built to make Earth legible"
          breadcrumb={[{ label: "Home", to: "/" }, { label: "About Us" }]}
        />

        <section className="pb-[var(--space-section-sm)]">
          <SectionContainer size="wide">
            <AnimatedSection>
              <p className="eyebrow">Our leadership</p>
              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <LeadershipProfileCard role="Founder" name={companyLeadership.founderName} />
                {companyLeadership.coFounders.map((name) => (
                  <LeadershipProfileCard key={name} role="Co-Founder" name={name} />
                ))}
              </div>
            </AnimatedSection>

            <AnimatedSection className="mt-14">
              <div className="gvrze-info-note rounded-[1.25rem] p-10 md:p-14">
                <p className="eyebrow">Where we are</p>
                <h2 className="mt-5 max-w-2xl leading-[1.15] tracking-tight">
                  Phase one is the foundation: the design system, the shell and the map of everything
                  still to build.
                </h2>
                <p className="mt-6 max-w-2xl text-base leading-relaxed">
                  The quiz engine, tournaments, live trivia, achievements, payments and creator tools
                  are all planned modules. They will arrive inside this same universe rather than
                  beside it.
                </p>
              </div>
            </AnimatedSection>
          </SectionContainer>
        </section>
      </PageShell>
    </InfoPageShell>
  );
}
