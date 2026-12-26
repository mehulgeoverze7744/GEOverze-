import { Link } from "@tanstack/react-router";
import { DoorOpen, Lock, Plus, Users } from "lucide-react";
import { useEffect } from "react";

import { PageShell } from "@/components/layout/PageShell";
import { AnimatedSection, GeoButton, SectionContainer } from "@/components/shared";
import { MetaChip } from "@/features/play/components/Badges";
import { MembershipUpgradePrompt } from "@/features/pricing/components/MembershipUpgradePrompt";
import { useMyMembership } from "@/features/pricing/hooks/useMyMembership";
import {
  competitiveQuotaUpgradePrompt,
  isCompetitiveQuotaExhausted,
} from "@/features/pricing/lib/gamingPlanAllowances";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";
import { resetQuizRun } from "@/stores/quizStore";

/** /play/multiplayer — private-room entry: create or join by code. */
export function MultiplayerHubScreen() {
  const signedIn = useAuthStore(selectIsSignedIn);
  const { membership } = useMyMembership();
  const quotaBlocked = membership ? isCompetitiveQuotaExhausted(membership, "multiplayer") : false;
  const quotaPrompt =
    membership && quotaBlocked
      ? competitiveQuotaUpgradePrompt(membership, "multiplayer")
      : null;

  useEffect(() => {
    resetQuizRun();
  }, []);

  if (!signedIn) {
    return (
      <PageShell>
        <SectionContainer className="pt-[var(--space-section-sm)] pb-[var(--space-section-sm)]">
          <AnimatedSection className="mx-auto max-w-xl text-center">
            <MetaChip tone="bronze">
              <Lock className="h-3 w-3" strokeWidth={2.2} aria-hidden />
              Multiplayer
            </MetaChip>
            <h1 className="mt-5 text-[clamp(1.8rem,4vw,2.6rem)] font-semibold tracking-tight text-foreground">
              Sign in to play together
            </h1>
            <p className="mt-4 text-[0.9rem] leading-relaxed text-foreground/60">
              Private multiplayer rooms require an account so your room code, roster and progression
              stay tied to you.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <GeoButton variant="solid" size="lg" asChild>
                <Link to="/auth/login">Sign in</Link>
              </GeoButton>
              <GeoButton variant="dark" size="lg" asChild>
                <Link to="/ggaming/modes">Back to modes</Link>
              </GeoButton>
            </div>
          </AnimatedSection>
        </SectionContainer>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <SectionContainer className="pt-[var(--space-section-sm)] pb-[var(--space-section-sm)]">
        <AnimatedSection className="mx-auto max-w-3xl text-center">
          <MetaChip tone="bronze">
            <Users className="h-3 w-3" strokeWidth={2.2} aria-hidden />
            Private Multiplayer
          </MetaChip>
          <h1 className="mt-5 text-[clamp(1.8rem,4vw,2.8rem)] font-semibold leading-[1.08] tracking-tight text-foreground">
            Gather your crew
          </h1>
          <p className="mt-4 text-[0.9rem] leading-relaxed text-foreground/60">
            Create a private room, share the six-character code, and start once at least three
            players are ready.
          </p>
        </AnimatedSection>

        {quotaPrompt ? (
          <AnimatedSection className="mx-auto mt-10 max-w-xl">
            <MembershipUpgradePrompt
              requiredTier={quotaPrompt.requiredTier}
              title={quotaPrompt.title}
              description={quotaPrompt.description}
            />
          </AnimatedSection>
        ) : null}

        <AnimatedSection className="mx-auto mt-10 grid max-w-2xl gap-4 sm:grid-cols-2">
          <GeoButton variant="solid" size="lg" className="h-auto flex-col gap-3 py-8" asChild>
            <Link to="/ggaming/multiplayer/create">
              <Plus className="h-5 w-5" strokeWidth={2.2} aria-hidden />
              Create room
            </Link>
          </GeoButton>
          <GeoButton variant="dark" size="lg" className="h-auto flex-col gap-3 py-8" asChild>
            <Link to="/ggaming/multiplayer/join">
              <DoorOpen className="h-5 w-5" strokeWidth={2.2} aria-hidden />
              Join with code
            </Link>
          </GeoButton>
        </AnimatedSection>

        <p className="mx-auto mt-8 max-w-xl text-center text-[0.72rem] text-foreground/50">
          Public matchmaking is not available yet. This phase supports private room codes only.
        </p>
      </SectionContainer>
    </PageShell>
  );
}
