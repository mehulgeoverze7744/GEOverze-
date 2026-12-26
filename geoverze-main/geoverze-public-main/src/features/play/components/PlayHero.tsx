import { Shuffle } from "lucide-react";

import { AnimatedCounter, Breadcrumb, GeoButton, SectionContainer } from "@/components/shared";
import { useStreakStats } from "@/features/progression/hooks/useStreakStats";
import { useAccountPlayer } from "@/lib/account/useAccountData";
import { GameCard } from "./GameCard";

/** Lobby hero: heading, stat pills and the random-quiz CTA. */
export function PlayHero({ onRandom }: { onRandom: () => void }) {
  const player = useAccountPlayer();
  const { stats: streak } = useStreakStats();
  const stats = [
    {
      id: "streak",
      label: "Streak",
      value: streak.current,
      suffix: streak.current === 1 ? " day" : " days",
      emoji: "🔥",
    },
    { id: "quizzes", label: "Quizzes", value: player.totalQuizzes, emoji: "🎯" },
    { id: "credits", label: "Credits", value: player.credits, emoji: "🪙" },
  ] as const;

  return (
    <section className="pt-10 pb-[var(--space-section-sm)]">
      <SectionContainer size="wide">
        <Breadcrumb
          items={[{ label: "Home", to: "/" }, { label: "Gaming" }]}
          className="mb-4"
        />
        <p className="eyebrow">GVRZE Gaming</p>
        <h1 className="mt-3 font-black leading-[1] tracking-tight text-foreground text-[clamp(2.4rem,6vw,4.2rem)]">
          <span className="text-gradient-bronze">Gaming</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm font-bold leading-relaxed text-foreground/60 md:text-base">
          Interactive geography quizzes, multiplayer challenges, PvP duels and party games — play
          solo or with friends on GVRZE.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <GameCard
              key={stat.id}
              raised
              interactive={false}
              className="flex items-center gap-3 rounded-xl px-4 py-3.5"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-bronze/30 bg-bronze/12">
                <span
                  aria-hidden="true"
                  className="select-none text-[22px] leading-none"
                  style={{
                    fontFamily:
                      '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif',
                    fontVariantEmoji: "emoji",
                    color: "initial",
                    WebkitTextFillColor: "initial",
                  }}
                >
                  {stat.emoji}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-[0.62rem] font-bold uppercase tracking-[0.18em] text-foreground/50">
                  {stat.label}
                </span>
                <span className="block text-lg font-black tracking-tight text-foreground">
                  <AnimatedCounter value={stat.value} />
                  {"suffix" in stat ? (
                    <span className="text-xs font-bold text-foreground/50">{stat.suffix}</span>
                  ) : null}
                </span>
              </span>
            </GameCard>
          ))}
        </div>

        <div className="mt-8">
          <GeoButton variant="solid" size="xl" className="cta-pulse" onClick={onRandom}>
            <Shuffle className="h-4 w-4" strokeWidth={2.4} />
            Play Random Quiz
          </GeoButton>
        </div>
      </SectionContainer>
    </section>
  );
}
