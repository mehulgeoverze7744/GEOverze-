import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect } from "react";

import { quitPlaySession, rememberPlayExitOrigin, resolvePlayExitCategory } from "@/features/play/exit";
import { useQuizStore, type QuizMode } from "@/stores/quizStore";
import { OpponentPanel } from "../components/OpponentPanel";
import { QuizPlay } from "../components/QuizPlay";
import { useQuizSet } from "../hooks/useQuizSet";
import { shouldStartOrHydratePlayRun } from "../lib/playSessionGuard";
import { persistFinishedRun } from "../lib/quizResultPersist";
import { loadQuizRun } from "../lib/quizRunPersist";

type PlayRoute = "/ggaming/quiz/solo" | "/ggaming/quiz/pvp" | "/ggaming/quiz/multiplayer";

/**
 * Shared route screen for every play mode.
 *
 * Solo, duel and multiplayer run the same engine; only the header label and the
 * opponent panel differ while the realtime service is still to come.
 */
export function QuizPlayScreen({ mode, from }: { mode: QuizMode; from: PlayRoute }) {
  const { quiz, category } = useSearch({ from });
  const navigate = useNavigate();
  const status = useQuizStore((s) => s.status);
  const quizId = useQuizStore((s) => s.quizId);
  const storeMode = useQuizStore((s) => s.mode);
  const start = useQuizStore((s) => s.start);
  const hydrate = useQuizStore((s) => s.hydrate);
  const { set, loading, error } = useQuizSet(quiz);

  useEffect(() => {
    const exitMode = mode === "pvp" || mode === "multiplayer" ? mode : "solo";
    const categoryId = resolvePlayExitCategory({
      searchCategory: category,
      quizCategoryId: set?.categoryId,
      mode: exitMode,
    });
    if (categoryId) rememberPlayExitOrigin({ categoryId, mode: exitMode });
  }, [category, mode, set?.categoryId]);

  // Deep-linked or refreshed runs start cleanly rather than showing an empty state.
  // Guard on set being loaded — do not call start() until questions are available.
  useEffect(() => {
    if (!set) return;
    if (
      !shouldStartOrHydratePlayRun({
        status,
        quizId,
        storeMode,
        setId: set.id,
        mode,
      })
    ) {
      return;
    }
    const saved = loadQuizRun(`${mode}:${set.id}`);
    if (saved && saved.quizId === set.id && saved.mode === mode) {
      hydrate(saved);
    } else {
      start(set.id, mode);
    }
  }, [hydrate, mode, quizId, set, start, status, storeMode]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div
          className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-bronze"
          aria-label="Loading quiz…"
        />
      </div>
    );
  }

  if (error || !set) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-[0.9rem] text-foreground/60">
          {error ?? "Could not load quiz. Please try again."}
        </p>
        <Link
          to="/ggaming"
          className="text-[0.85rem] font-medium text-bronze underline-offset-2 hover:text-bronze-glow hover:underline"
        >
          Back to hub
        </Link>
      </div>
    );
  }

  return (
    <QuizPlay
      set={set}
      mode={mode}
      sidebar={mode === "pvp" || mode === "multiplayer" ? <OpponentPanel mode={mode} /> : undefined}
      onFinish={() => {
        const run = useQuizStore.getState();
        persistFinishedRun({
          set,
          answers: run.answers,
          startedAt: run.startedAt,
          finishedAt: run.finishedAt,
          attemptId: run.attemptId,
          mode: run.mode,
        });
        navigate({
          to: "/ggaming/quiz/result",
          search: {
            quiz: set.id,
            attempt: run.attemptId ?? undefined,
          },
        });
      }}
      onExit={async () => {
        const exitMode = mode === "pvp" || mode === "multiplayer" ? mode : "solo";
        const target = await quitPlaySession({
          mode: exitMode,
          persistScope: `${mode}:${set.id}`,
          searchCategory: category,
          quizCategoryId: set.categoryId,
        });
        await navigate({ ...target, replace: true });
      }}
    />
  );
}
