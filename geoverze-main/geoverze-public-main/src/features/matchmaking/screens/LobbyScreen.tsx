import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowLeft, Clock, HelpCircle, Play, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { PageShell } from "@/components/layout/PageShell";
import { AnimatedSection, GeoButton, ProgressRing, SectionContainer } from "@/components/shared";
import { DifficultyBadge, MetaChip } from "@/features/play/components/Badges";
import { SessionHero } from "@/features/play/components/SessionHero";
import { GAME_MODES } from "@/features/play/data/gameModes";
import { thumbnailForQuizSession } from "@/features/play/data/sessionArtwork";
import { defaultPublishedQuizId } from "@/features/play/data/quizzes";
import { usePublishedQuizzes } from "@/features/play/hooks/usePublishedQuizzes";
import { useQuizSet } from "@/features/quiz";
import { selectUser, useAuthStore } from "@/stores/authStore";
import { useMatchStore } from "@/stores/matchStore";
import { useQuizStore, type QuizMode } from "@/stores/quizStore";
import { PlayerSlot, ReservedSlot } from "../components/PlayerSlot";
import { LOBBY_RULES, YOU } from "../data/players";

const COUNTDOWN = 10;
const ROOM_SIZE: Record<string, number> = { pvp: 1, multiplayer: 3 };
const RUN_MODE: Record<string, QuizMode> = {
  pvp: "pvp",
  multiplayer: "multiplayer",
  practice: "practice",
};

/** /play/lobby — the pre-game room: roster, rules, ready state and countdown. */
export function LobbyScreen() {
  const { mode, quiz } = useSearch({ from: "/ggaming/lobby" });
  const navigate = useNavigate();
  const resolvedMode = mode ?? "solo";
  const { quizzes, loading: catalogLoading, error: catalogError } = usePublishedQuizzes();
  const resolvedQuizId = quiz ?? defaultPublishedQuizId(quizzes);
  const { set: rawSet, loading: setLoading, error: setError } = useQuizSet(resolvedQuizId);
  // Provide a stable fallback shape while loading so downstream JSX that reads
  // `set.*` always has a value.  The loading spinner hides the partial state.
  const set = rawSet;
  const modeMeta = GAME_MODES.find((m) => m.id === resolvedMode);

  const user = useAuthStore(selectUser);
  const roster = useMatchStore((s) => s.roster);
  const ready = useMatchStore((s) => s.ready);
  const resolveMatch = useMatchStore((s) => s.resolveMatch);
  const toggleReady = useMatchStore((s) => s.toggleReady);
  const startRun = useQuizStore((s) => s.start);

  const [youReady, setYouReady] = useState(false);
  const [countdown, setCountdown] = useState(COUNTDOWN);

  const social = resolvedMode === "pvp" || resolvedMode === "multiplayer";

  useEffect(() => {
    if (social && roster.length === 0) resolveMatch(ROOM_SIZE[resolvedMode] ?? 1);
  }, [social, roster.length, resolveMatch, resolvedMode]);

  useEffect(() => {
    if (modeMeta?.comingSoon) {
      void navigate({ to: "/ggaming" });
    }
  }, [modeMeta?.comingSoon, navigate]);

  const launch = () => {
    if (!set || modeMeta?.comingSoon) return;
    startRun(set.id, RUN_MODE[resolvedMode] ?? "solo");
    const target =
      resolvedMode === "pvp"
        ? "/ggaming/quiz/pvp"
        : resolvedMode === "multiplayer"
          ? "/ggaming/quiz/multiplayer"
          : "/ggaming/quiz/solo";
    navigate({ to: target, search: { quiz: set.id } });
  };

  useEffect(() => {
    if (!youReady) {
      setCountdown(COUNTDOWN);
      return;
    }
    const timer = window.setInterval(() => setCountdown((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [youReady]);

  useEffect(() => {
    if (youReady && countdown === 0) launch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youReady, countdown]);

  const seats = [
    {
      ...YOU,
      username: user?.username ?? user?.displayName ?? YOU.username,
      avatarId: user?.avatarId ?? null,
      avatarUrl: user?.avatarUrl ?? null,
    },
    ...roster,
  ];

  if (catalogLoading || setLoading) {
    return (
      <PageShell>
        <div className="flex min-h-[70vh] items-center justify-center">
          <div
            className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-bronze"
            aria-label="Loading lobby…"
          />
        </div>
      </PageShell>
    );
  }

  if (catalogError || setError || !set) {
    return (
      <PageShell>
        <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-[0.9rem] text-foreground/60">
            {setError ??
              catalogError ??
              "No published quizzes are available for this mode yet. Pick a quiz from the catalog."}
          </p>
          <GeoButton asChild variant="solid" size="md">
            <Link to="/ggaming/search" search={{ q: undefined, category: undefined }}>
              Browse quizzes
            </Link>
          </GeoButton>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <SectionContainer
        size="wide"
        className="play-lobby-room pt-[var(--space-section-sm)] pb-[var(--space-section-sm)]"
      >
        <AnimatedSection className="min-w-0">
          <Link
            to="/ggaming/modes"
            className="inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-bronze hover:text-bronze-glow"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
            Change mode
          </Link>
          <div className="play-lobby-header mt-5 flex flex-col items-stretch gap-5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <div className="play-lobby-header__copy min-w-0">
              <MetaChip tone="bronze">{modeMeta?.title ?? "Solo"} lobby</MetaChip>
              <h1 className="mt-4 text-[clamp(1.8rem,4vw,2.7rem)] font-semibold leading-[1.08] tracking-tight text-foreground">
                Room ready
              </h1>
              <p className="mt-3 max-w-xl text-[0.9rem] leading-relaxed text-foreground/60">
                Confirm the set, mark yourself ready and the round starts on the countdown.
              </p>
            </div>
            <div className="play-lobby-header__ring mx-auto shrink-0 sm:mx-0">
              <ProgressRing
                value={((COUNTDOWN - countdown) / COUNTDOWN) * 100}
                size={104}
                label="Countdown"
              >
                <span className="text-[1.3rem] font-semibold tabular-nums text-foreground">
                  {youReady ? countdown : COUNTDOWN}
                </span>
              </ProgressRing>
            </div>
          </div>
        </AnimatedSection>

        <div className="play-lobby-layout mt-10 grid min-w-0 gap-6 lg:grid-cols-[1.3fr_1fr]">
          <AnimatedSection className="min-w-0">
            <h2 className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-foreground/50">
              Players
            </h2>
            <div className="play-lobby-roster mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
              {seats.map((player) => (
                <PlayerSlot
                  key={player.id}
                  player={player}
                  ready={player.you ? youReady : Boolean(ready[player.id])}
                  onToggleReady={(id) => {
                    setYouReady((v) => !v);
                    toggleReady(id);
                  }}
                />
              ))}

              <ReservedSlot
                label="GeoDeal seat"
                note="A future co-op slot. Reserved in the layout, inactive until GeoDeal ships."
              />
            </div>

            <section className="game-surface mt-6 rounded-2xl p-5 sm:p-6" aria-label="Room rules">
              <h2 className="flex items-center gap-2 text-[0.95rem] font-semibold tracking-tight text-foreground">
                <ShieldCheck className="h-4 w-4 text-bronze" strokeWidth={1.9} aria-hidden />
                Room rules
              </h2>
              <ul className="mt-4 space-y-2.5">
                {LOBBY_RULES.map((rule) => (
                  <li
                    key={rule}
                    className="flex gap-2.5 text-[0.82rem] leading-relaxed text-foreground/60"
                  >
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-bronze"
                      aria-hidden
                    />
                    {rule}
                  </li>
                ))}
              </ul>
            </section>
          </AnimatedSection>

          <AnimatedSection className="min-w-0">
            <div className="game-surface overflow-hidden rounded-2xl">
              <SessionHero
                art={set.art}
                thumbnail={thumbnailForQuizSession(set.id)}
                className="h-36"
              />
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <DifficultyBadge level={set.difficulty} />
                  <MetaChip>
                    <HelpCircle className="h-3 w-3" strokeWidth={2.2} aria-hidden />
                    {set.questions.length} questions
                  </MetaChip>
                  <MetaChip>
                    <Clock className="h-3 w-3" strokeWidth={2.2} aria-hidden />~{set.minutes} min
                  </MetaChip>
                </div>
                <h2 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                  {set.title}
                </h2>
                <p className="mt-2 text-[0.84rem] leading-relaxed text-foreground/55">
                  {set.description}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <MetaChip tone="bronze">+{set.rewards.credits} credits</MetaChip>
                  <MetaChip tone="bronze">+{set.rewards.credits} credits</MetaChip>
                </div>
                <GeoButton variant="solid" size="lg" className="mt-6 w-full" onClick={launch}>
                  <Play className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                  Start now
                </GeoButton>
                <GeoButton asChild variant="ghost" size="md" className="mt-3 w-full">
                  <Link to="/ggaming/quiz" search={{ quiz: set.id }}>
                    Change quiz
                  </Link>
                </GeoButton>
                <p className="mt-4 flex items-center gap-2 text-[0.72rem] text-foreground/50">
                  <Sparkles className="h-3.5 w-3.5 text-bronze" strokeWidth={1.8} aria-hidden />
                  This quick lobby uses illustrative opponents. For live matches, use PvP or
                  Multiplayer rooms.
                </p>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </SectionContainer>
    </PageShell>
  );
}
