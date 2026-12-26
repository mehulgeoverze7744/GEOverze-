import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { PageShell } from "@/components/layout/PageShell";
import { GeoButton, SectionContainer } from "@/components/shared";
import { dashboardQuizAttemptsQueryKey } from "@/features/dashboard/hooks/useDashboardQuizAttempts";
import { quizProgressStatsQueryKey } from "@/features/dashboard/hooks/useQuizProgressStats";
import { streakStatsQueryKey } from "@/features/progression/data/fetchStreakStats";
import { QuizPlay } from "@/features/quiz/components/QuizPlay";
import { useQuizSet } from "@/features/quiz";
import { selectUser, useAuthStore } from "@/stores/authStore";
import { refreshProgression } from "@/lib/supabase/auth-sync";
import { useQuizStore } from "@/stores/quizStore";
import { clearQuizRun, loadQuizRun, saveQuizRun } from "@/features/quiz/lib/quizRunPersist";
import { quitPlaySession, rememberPlayExitOrigin, resolvePlayExitCategory, useGameExitGuard } from "@/features/play/exit";
import { LiveMatchStandings } from "@/features/rooms/components/LiveMatchStandings";
import { PvpMatchResult } from "../components/PvpMatchResult";
import { PvpOpponentPanel } from "../components/PvpOpponentPanel";
import { submitPvpAttempt } from "../data/pvpRoomApi";
import { buildAnswerPayload } from "../lib/buildAnswerPayload";
import type { PvpRoomState } from "../types";

type PvpMatchScreenProps = {
  roomId: string | undefined;
  code: string | undefined;
  category?: string;
  state: PvpRoomState | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

/** PvP match — quiz play, submission, waiting, and final results. */
export function PvpMatchScreen({
  roomId,
  code,
  category,
  state,
  loading,
  error,
  refresh,
}: PvpMatchScreenProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore(selectUser);
  const { set, loading: setLoading } = useQuizSet(state?.room.quiz_id, { allowSuspended: true });

  const quizStatus = useQuizStore((s) => s.status);
  const answers = useQuizStore((s) => s.answers);
  const attemptId = useQuizStore((s) => s.attemptId);
  const startedAt = useQuizStore((s) => s.startedAt);
  const finishedAt = useQuizStore((s) => s.finishedAt);
  const start = useQuizStore((s) => s.start);
  const hydrate = useQuizStore((s) => s.hydrate);
  const index = useQuizStore((s) => s.index);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  /** Tracks which room_id received a fresh local quiz run via start(). */
  const initializedRoomIdRef = useRef<string | null>(null);
  const hasFiredRef = useRef(false);

  const you = state?.participants.find((p) => p.user_id === user?.id) ?? null;
  const roomCompleted = state?.room.status === "completed";
  const roomCancelled = state?.room.status === "cancelled";
  const youSubmitted = Boolean(you?.submitted_at);
  const youLeft = Boolean(you?.left_at);
  const rewardsSettled = Boolean(state?.room.rewards_settled_at);

  const quitMatch = useCallback(async () => {
    const target = await quitPlaySession({
      mode: "pvp",
      persistScope: roomId ? `pvp:${roomId}` : `pvp:${set?.id ?? "unknown"}`,
      roomId,
      searchCategory: category,
      quizCategoryId: set?.categoryId,
      skipRoomLeave: roomCompleted,
      destination: "hub",
    });
    await navigate({ ...target, replace: true });
  }, [category, navigate, roomCompleted, roomId, set?.categoryId, set?.id]);

  useEffect(() => {
    const categoryId = resolvePlayExitCategory({
      searchCategory: category,
      quizCategoryId: set?.categoryId,
      mode: "pvp",
    });
    if (categoryId) rememberPlayExitOrigin({ categoryId, mode: "pvp" });
  }, [category, set?.categoryId]);

  const exitGuardActive =
    Boolean(state && roomId && !youLeft) &&
    ((state.room.status === "playing" && quizStatus !== "active") ||
      state.room.status === "completed");

  useGameExitGuard({
    when: exitGuardActive,
    onQuit: quitMatch,
    handlesNavigation: true,
  });

  useEffect(() => {
    if (!roomCompleted || !rewardsSettled || !user?.id) return;
    void refreshProgression(user.id);
    void queryClient.invalidateQueries({ queryKey: quizProgressStatsQueryKey });
    void queryClient.invalidateQueries({ queryKey: dashboardQuizAttemptsQueryKey });
    void queryClient.invalidateQueries({ queryKey: streakStatsQueryKey });
  }, [roomCompleted, rewardsSettled, user?.id, queryClient]);

  // Reset room-scoped guards when entering a different PvP room.
  useEffect(() => {
    initializedRoomIdRef.current = null;
    hasFiredRef.current = false;
  }, [roomId]);

  // Start exactly one fresh quiz run per room while playing and not yet submitted.
  useEffect(() => {
    if (!roomId || !set || !state || state.room.status !== "playing" || youSubmitted || youLeft) return;
    if (initializedRoomIdRef.current === roomId) return;

    const saved = loadQuizRun(`pvp:${roomId}`);
    if (saved && saved.roomId === roomId && saved.quizId === set.id) {
      hydrate(saved);
    } else {
      start(set.id, "pvp");
    }
    initializedRoomIdRef.current = roomId;
    hasFiredRef.current = false;
  }, [hydrate, roomId, set, start, state, youLeft, youSubmitted]);

  useEffect(() => {
    if (!roomId || !set || !attemptId || quizStatus !== "active" || youSubmitted || youLeft) return;
    saveQuizRun(`pvp:${roomId}`, {
      quizId: set.id,
      mode: "pvp",
      roomId,
      index,
      answers,
      startedAt,
      attemptId,
      status: quizStatus,
    });
  }, [answers, attemptId, index, quizStatus, roomId, set, startedAt, youLeft, youSubmitted]);

  // Submit answers once when the local run for this room finishes.
  const submitAttempt = useCallback(async () => {
    if (
      !roomId ||
      !attemptId ||
      !set ||
      initializedRoomIdRef.current !== roomId ||
      state?.room.status !== "playing" ||
      youSubmitted ||
      youLeft ||
      quizStatus !== "complete" ||
      hasFiredRef.current
    ) {
      return;
    }

    hasFiredRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    const durationMs = Math.max(1, (finishedAt ?? Date.now()) - (startedAt ?? 0));
    const validQuestionIds = set.questions.map((q) => q.id);
    const payload = buildAnswerPayload(answers, validQuestionIds, set.questions);

    try {
      await submitPvpAttempt(roomId, attemptId, durationMs, payload);
      clearQuizRun(`pvp:${roomId}`);
      await refresh();
    } catch (err) {
      hasFiredRef.current = false;
      const message = err instanceof Error ? err.message : "Could not submit duel answers";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }, [
    answers,
    attemptId,
    finishedAt,
    quizStatus,
    refresh,
    roomId,
    set,
    startedAt,
    state?.room.status,
    youLeft,
    youSubmitted,
  ]);

  useEffect(() => {
    if (submitError) return;
    void submitAttempt();
  }, [submitAttempt, submitError]);

  if (loading || setLoading) {
    return (
      <PageShell>
        <div className="flex min-h-[70vh] items-center justify-center">
          <div
            className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-bronze"
            aria-label="Loading match…"
          />
        </div>
      </PageShell>
    );
  }

  if (!roomId || !set || !state) {
    return (
      <PageShell>
        <SectionContainer className="pt-[var(--space-section-sm)]">
          <div className="game-surface rounded-2xl p-7 text-center">
            <h1 className="text-xl font-semibold text-foreground">Match unavailable</h1>
            <p className="mt-2 text-[0.9rem] text-foreground/60">
              {error ?? "This match could not be loaded."}
            </p>
            <GeoButton variant="solid" size="md" className="mt-6" asChild>
              <Link to="/ggaming/pvp">Back to PvP</Link>
            </GeoButton>
          </div>
        </SectionContainer>
      </PageShell>
    );
  }

  if (roomCompleted) {
    return (
      <PvpMatchResult
        set={set}
        room={state.room}
        participants={state.participants}
        youUserId={user?.id}
        roomCode={code}
      />
    );
  }

  if (roomCancelled || youLeft) {
    return (
      <PageShell>
        <SectionContainer className="pt-[var(--space-section-sm)]">
          <LiveMatchStandings
            mode="pvp"
            variant="page"
            title={set.title}
            roomCode={code ?? state.room.room_code}
            room={{ ...state.room, server_time: state.server_time }}
            participants={state.participants}
            youUserId={user?.id}
            waitingMessage="This duel ended because a player left. No winner is declared."
          />
          <div className="mx-auto mt-6 max-w-lg">
            <GeoButton variant="solid" size="md" className="w-full" asChild>
              <Link to="/ggaming/pvp">Back to PvP</Link>
            </GeoButton>
          </div>
        </SectionContainer>
      </PageShell>
    );
  }

  if (
    submitting ||
    (quizStatus === "complete" &&
      !youSubmitted &&
      !submitError &&
      initializedRoomIdRef.current === roomId)
  ) {
    return (
      <PageShell>
        <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4">
          <Loader2 className="h-6 w-6 animate-spin text-bronze" aria-hidden />
          <p className="text-[0.9rem] text-foreground/60">Submitting your answers…</p>
        </div>
      </PageShell>
    );
  }

  if (youSubmitted && !roomCompleted) {
    return (
      <PageShell>
        <SectionContainer className="pt-[var(--space-section-sm)]">
          <LiveMatchStandings
            mode="pvp"
            variant="page"
            title={set.title}
            roomCode={code ?? state.room.room_code}
            room={{ ...state.room, server_time: state.server_time }}
            participants={state.participants}
            youUserId={user?.id}
            youScore={you?.score}
            youCorrect={you?.correct}
            youTotal={you?.total}
          />
        </SectionContainer>
      </PageShell>
    );
  }

  if (submitError) {
    return (
      <PageShell>
        <SectionContainer className="pt-[var(--space-section-sm)]">
          <div className="game-surface mx-auto max-w-lg rounded-2xl p-8 text-center">
            <h1 className="text-xl font-semibold text-foreground">Submission failed</h1>
            <p className="mt-2 text-[0.9rem] text-foreground/60">{submitError}</p>
            <GeoButton
              variant="solid"
              size="md"
              className="mt-6"
              onClick={() => {
                setSubmitError(null);
                void submitAttempt();
              }}
            >
              Retry submission
            </GeoButton>
          </div>
        </SectionContainer>
      </PageShell>
    );
  }

  return (
    <QuizPlay
      set={set}
      mode="pvp"
      sidebar={
        <PvpOpponentPanel
          room={state.room}
          serverTime={state.server_time}
          participants={state.participants}
          youUserId={user?.id}
        />
      }
      onFinish={() => {
        /* finish() is called inside QuizPlay; submission effect handles RPC */
      }}
      onExit={() => quitMatch()}
    />
  );
}
