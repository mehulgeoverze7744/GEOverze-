import { Link, useNavigate, useSearch } from "@tanstack/react-router";

import { PageShell } from "@/components/layout/PageShell";
import { parsePlayCategoryParam, rememberPlayExitOrigin } from "@/features/play/exit";
import { useQuizStore } from "@/stores/quizStore";
import { QuizLayout } from "../components/QuizLayout";
import { QuizLobby } from "../components/QuizLobby";
import { useQuizSet } from "../hooks/useQuizSet";

/** Route screen for /play/quiz — the pre-run lobby. */
export function QuizLobbyScreen() {
  const { quiz, category } = useSearch({ from: "/ggaming/quiz/" });
  const navigate = useNavigate();
  const start = useQuizStore((s) => s.start);
  const { set, loading, error } = useQuizSet(quiz);

  if (loading) {
    return (
      <PageShell>
        <QuizLayout
          width="wide"
          className="flex min-h-[70vh] items-center justify-center pt-8"
        >
          <div
            className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-bronze"
            aria-label="Loading quiz…"
          />
        </QuizLayout>
      </PageShell>
    );
  }

  if (error || !set) {
    return (
      <PageShell>
        <QuizLayout
          width="wide"
          className="flex min-h-[70vh] flex-col items-center justify-center gap-4 pt-8 text-center"
        >
          <p className="text-[0.9rem] text-foreground/60">
            {error ?? "Could not load quiz. Please try again."}
          </p>
          <Link
            to="/ggaming"
            className="text-[0.85rem] font-medium text-bronze underline-offset-2 hover:text-bronze-glow hover:underline"
          >
            Back to hub
          </Link>
        </QuizLayout>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <QuizLayout width="wide" className="pt-8 pb-8">
        <QuizLobby
          set={set}
          onStart={() => {
            const originCategory = parsePlayCategoryParam(category) ?? parsePlayCategoryParam(set.categoryId);
            if (originCategory) rememberPlayExitOrigin({ categoryId: originCategory, mode: "solo" });
            start(set.id, "solo");
            navigate({
              to: "/ggaming/quiz/solo",
              search: { quiz: set.id, category: originCategory },
            });
          }}
        />
      </QuizLayout>
    </PageShell>
  );
}
