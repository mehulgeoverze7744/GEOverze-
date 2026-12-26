import { ArrowLeft, ArrowRight, Check, Flag, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { GeoButton } from "@/components/shared";
import { useGameExit, useGameExitGuard } from "@/features/play/exit";
import { useAccountCredits } from "@/lib/account/useAccountData";
import { refreshProgression } from "@/lib/supabase/auth-sync";
import { cn } from "@/lib/utils";
import { selectIsSignedIn, selectUser, useAuthStore } from "@/stores/authStore";
import { useProgressionStore } from "@/stores/progressionStore";
import { useQuizStore, type QuizMode } from "@/stores/quizStore";
import { activateEmojiQuizLifeline } from "../data/activateEmojiLifeline";
import type { Choice, QuizSet } from "../data/types";
import { isEmojiRebusMedia } from "../lib/emojiMedia";
import { gradeEmojiLifelineAnswer, lifelineOptionsForQuestion } from "../lib/emojiLifeline";
import {
  SOLO_GUIDED_QUESTION_COUNT,
  isSoloQuizPlayMode,
  shouldAutoShowSoloOptions,
  shouldChargeForOptionReveal,
  soloQuizPhaseForIndex,
} from "../lib/soloQuizProgression";
import { loadQuizRun, saveQuizRun } from "../lib/quizRunPersist";
import { resolveMediaSrcSync } from "../lib/mediaUrl";
import { correctLabels, isCorrect, isPlayable } from "../lib/session";
import { QuestionRenderer } from "./QuestionRenderer";
import { QuizHeader } from "./QuizHeader";
import { QuizLayout } from "./QuizLayout";

const MODE_LABEL: Record<QuizMode, string> = {
  solo: "Solo",
  pvp: "1v1 duel",
  multiplayer: "Multiplayer",
  practice: "Practice",
};

/**
 * The play screen — one engine for every mode and question type.
 *
 * Flow per question: select → check (locks and grades locally) → next. Skipping
 * records an unanswered result so the summary stays honest.
 */
export function QuizPlay({
  set,
  mode,
  onFinish,
  onExit,
  sidebar,
}: {
  set: QuizSet;
  mode: QuizMode;
  onFinish: () => void;
  onExit: () => void | Promise<void>;
  sidebar?: React.ReactNode;
}) {
  const index = useQuizStore((s) => s.index);
  const answers = useQuizStore((s) => s.answers);
  const startedAt = useQuizStore((s) => s.startedAt);
  const attemptId = useQuizStore((s) => s.attemptId);
  const quizStatus = useQuizStore((s) => s.status);
  const record = useQuizStore((s) => s.record);
  const next = useQuizStore((s) => s.next);
  const previous = useQuizStore((s) => s.previous);
  const finish = useQuizStore((s) => s.finish);

  const user = useAuthStore(selectUser);
  const signedIn = useAuthStore(selectIsSignedIn);
  const credits = useAccountCredits();
  const persistScope = `${mode}:${set.id}`;

  const total = set.questions.length;
  const question = set.questions[Math.min(index, total - 1)]!;
  const recorded = answers[question.id];

  const [value, setValue] = useState<string[] | null>(null);
  const [locked, setLocked] = useState(false);
  const [questionStart, setQuestionStart] = useState(() => Date.now());
  const [lifelineActivating, setLifelineActivating] = useState(false);
  const lifelineInFlightRef = useRef(false);
  const [lifelineRevealedIds, setLifelineRevealedIds] = useState<string[]>(() => {
    const saved = loadQuizRun(persistScope);
    return saved?.lifelineRevealed ?? [];
  });
  const [lifelineOptionsByQuestion, setLifelineOptionsByQuestion] = useState<
    Record<string, Choice[]>
  >({});

  const lifelineRevealed = lifelineRevealedIds.includes(question.id);
  const soloPhase = isSoloQuizPlayMode(mode) ? soloQuizPhaseForIndex(index) : null;
  const guidedAutoOptions = shouldAutoShowSoloOptions(mode, index, question);
  const paidLifeline = shouldChargeForOptionReveal(mode, index, question, set.id);
  const optionsVisible = guidedAutoOptions || (paidLifeline && lifelineRevealed);
  const displayOptions = useMemo(() => {
    const cached = lifelineOptionsByQuestion[question.id];
    if (cached) return cached;
    if (optionsVisible) return lifelineOptionsForQuestion(question, set.questions);
    return null;
  }, [lifelineOptionsByQuestion, optionsVisible, question, set.questions]);

  const { requestExit } = useGameExit();
  useGameExitGuard({ when: quizStatus === "active", onQuit: onExit, handlesNavigation: true });

  useEffect(() => {
    const saved = loadQuizRun(persistScope);
    if (saved?.lifelineRevealed?.length) {
      setLifelineRevealedIds(saved.lifelineRevealed);
    }
  }, [attemptId, persistScope]);

  useEffect(() => {
    if (!displayOptions || lifelineOptionsByQuestion[question.id]) return;
    setLifelineOptionsByQuestion((prev) => ({
      ...prev,
      [question.id]: displayOptions,
    }));
  }, [displayOptions, lifelineOptionsByQuestion, question.id]);

  const activateLifeline = useCallback(async () => {
    if (useQuizStore.getState().status !== "active") return;
    if (!paidLifeline || lifelineRevealed || lifelineInFlightRef.current) return;
    if (!signedIn || !user?.id) {
      toast.error("Sign in to use Smart Lifeline.");
      return;
    }
    if (!attemptId) return;

    lifelineInFlightRef.current = true;
    setLifelineActivating(true);
    try {
      const result = await activateEmojiQuizLifeline({
        attemptId,
        quizId: set.id,
        questionId: question.id,
        playMode: mode,
      });
      if (result.insufficient_credits) {
        toast.error("You don't have enough credits to use this lifeline.");
        return;
      }
      if (!result.activated) {
        toast.error("Could not activate lifeline. Please try again.");
        return;
      }
      const resolvedOptions =
        result.options ?? lifelineOptionsForQuestion(question, set.questions);
      if (resolvedOptions.length < 4) {
        toast.error("Could not load answer options. Please try again.");
        return;
      }
      const player = useProgressionStore.getState().player;
      useProgressionStore.getState().setPlayer({
        ...player,
        credits: result.new_balance,
      });
      if (result.credits_spent > 0) {
        toast.success("Lifeline activated! 1 credit used.");
      } else if (result.already_activated) {
        toast.message("Options restored for this question.");
      }
      void refreshProgression(user.id);
      setLifelineRevealedIds((ids) =>
        ids.includes(question.id) ? ids : [...ids, question.id],
      );
      setLifelineOptionsByQuestion((prev) => ({
        ...prev,
        [question.id]: resolvedOptions,
      }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not activate lifeline.");
    } finally {
      lifelineInFlightRef.current = false;
      setLifelineActivating(false);
    }
  }, [
    attemptId,
    mode,
    paidLifeline,
    lifelineRevealed,
    question,
    set.id,
    set.questions,
    signedIn,
    user,
  ]);

  useEffect(() => {
    if (!attemptId) return;
    saveQuizRun(persistScope, {
      quizId: set.id,
      mode,
      index,
      answers,
      startedAt,
      attemptId,
      status: quizStatus,
      lifelineRevealed: lifelineRevealedIds,
    });
  }, [answers, attemptId, index, lifelineRevealedIds, mode, persistScope, quizStatus, set.id, startedAt]);

  // Re-entering a question shows its recorded result rather than a blank card.
  useEffect(() => {
    setValue(recorded?.value ?? null);
    setLocked(Boolean(recorded));
    setQuestionStart(Date.now());
  }, [question.id, recorded]);

  const playable = isPlayable(question);
  const sessionActive = quizStatus === "active";
  const canCheck =
    sessionActive &&
    !locked &&
    playable &&
    value !== null &&
    (question.type === "order"
      ? value.length === question.items.length
      : question.type === "dragdrop"
        ? value.length === question.items.length && value.every((entry) => entry.length > 0)
        : value.length > 0 && value[0] !== "");
  const isLast = index >= total - 1;

  const gradeCurrent = useCallback(() => {
    if (paidLifeline || guidedAutoOptions) {
      return gradeEmojiLifelineAnswer(
        question,
        value,
        optionsVisible,
        displayOptions ?? [],
      );
    }
    return isCorrect(question, value);
  }, [displayOptions, guidedAutoOptions, optionsVisible, paidLifeline, question, value]);

  const commit = useCallback(
    (skipped: boolean) => {
      if (useQuizStore.getState().status !== "active") return;
      let storedValue = skipped ? null : value;
      if (
        !skipped &&
        question.type === "typed" &&
        optionsVisible &&
        storedValue?.[0]?.startsWith("lifeline-")
      ) {
        const picked = (displayOptions ?? []).find((o) => o.id === storedValue![0]);
        if (picked?.label) storedValue = [picked.label];
      }
      record({
        questionId: question.id,
        value: storedValue,
        correct: skipped ? false : gradeCurrent(),
        skipped,
        elapsedMs: Date.now() - questionStart,
      });
      setLocked(true);
    },
    [displayOptions, gradeCurrent, optionsVisible, question.id, question.type, record, value, questionStart],
  );

  const advance = useCallback(() => {
    if (useQuizStore.getState().status !== "active") return;
    if (isLast) {
      finish();
      onFinish();
      return;
    }
    // Clear local selection before the next question renders so reused option IDs
    // (e.g. "a", "b") never appear selected on the following question.
    setValue(null);
    setLocked(false);
    next();
  }, [finish, isLast, next, onFinish]);

  // 1-9 pick an option, Enter checks or advances.
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (useQuizStore.getState().status !== "active") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        if (event.key === "Enter" && canCheck) commit(false);
        return;
      }
      if (event.key === "Enter") {
        if (locked) advance();
        else if (canCheck) commit(false);
        return;
      }
      if (locked || !/^[1-9]$/.test(event.key)) return;
      const slot = Number(event.key) - 1;
      if (paidLifeline && !lifelineRevealed) return;
      const options =
        optionsVisible
          ? (displayOptions ?? []).map((o) => o.id)
          : question.type === "single" || question.type === "multiple" || question.type === "image"
          ? question.options.map((o) => o.id)
          : question.type === "boolean"
            ? ["true", "false"]
            : question.type === "map"
              ? question.regions.map((region) => region.id)
              : [];
      const picked = options[slot];
      if (!picked) return;
      event.preventDefault();
      setValue((current) =>
        question.type === "multiple"
          ? (current ?? []).includes(picked)
            ? (current ?? []).filter((x) => x !== picked)
            : [...(current ?? []), picked]
          : [picked],
      );
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    advance,
    canCheck,
    commit,
    displayOptions,
    lifelineRevealed,
    optionsVisible,
    paidLifeline,
    locked,
    question,
  ]);

  useEffect(() => {
    const nextQuestion = set.questions[index + 1];
    if (!nextQuestion?.media || isEmojiRebusMedia(nextQuestion.media)) return;
    const art =
      "art" in nextQuestion.media && nextQuestion.media.art
        ? nextQuestion.media.art
        : undefined;
    const url = resolveMediaSrcSync(art);
    if (!url) return;
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  }, [index, set.questions]);

  const feedback = useMemo(() => {
    if (!locked) return null;
    if (recorded?.skipped) return { tone: "skipped" as const, title: "Skipped" };
    const ok = recorded?.correct ?? gradeCurrent();
    return ok
      ? { tone: "correct" as const, title: "Correct" }
      : { tone: "wrong" as const, title: "Not quite" };
  }, [gradeCurrent, locked, recorded?.correct, recorded?.skipped]);

  return (
    <QuizLayout
      width="wide"
      header={
        <QuizHeader
          title={set.title}
          modeLabel={MODE_LABEL[mode]}
          index={index}
          total={total}
          startedAt={startedAt}
          onExit={() => requestExit()}
        />
      }
    >
      <div className={cn("pt-5 sm:pt-8", sidebar && "grid gap-6 lg:grid-cols-[1fr_18rem]")}>
        <div>
          {soloPhase ? (
            <div
              className={cn(
                "mb-4 overflow-hidden rounded-2xl border px-4 py-3 transition-colors duration-500",
                soloPhase === "challenge"
                  ? "border-amber-200/80 bg-amber-50"
                  : "border-[#E2E8F0] bg-[#F8FAFC]",
              )}
            >
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#2b74c4]">
                {soloPhase === "guided" ? "Guided mode" : "Challenge mode"}
              </p>
              <p className="mt-1 text-[0.8rem] leading-relaxed text-[#475569]">
                {soloPhase === "guided"
                  ? `Questions 1–${SOLO_GUIDED_QUESTION_COUNT} include four answer options at no credit cost.`
                  : "Type your answer, or spend 1 credit to reveal four options. Manual answering stays free."}
              </p>
            </div>
          ) : null}
          <QuestionRenderer
            key={question.id}
            quizId={set.id}
            question={question}
            value={value}
            locked={locked}
            onSelect={(nextValue) => {
              if (!locked) setValue(nextValue);
            }}
            emojiLifeline={
              paidLifeline || guidedAutoOptions
                ? {
                    revealed: optionsVisible,
                    activating: lifelineActivating,
                    credits: signedIn ? credits : null,
                    signedIn,
                    shuffledOptions: displayOptions,
                    onReveal: () => void activateLifeline(),
                    hidePaidPrompt: guidedAutoOptions,
                    showTypeInput: paidLifeline,
                  }
                : null
            }
          />

          {feedback ? (
            <div
              aria-live="polite"
              className={cn(
                "mt-4 rounded-2xl border p-4",
                feedback.tone === "correct" && "border-emerald-200 bg-emerald-50",
                feedback.tone === "wrong" && "border-rose-200 bg-rose-50",
                feedback.tone === "skipped" && "border-[#E2E8F0] bg-[#F8FAFC]",
              )}
            >
              <p className="text-[0.9rem] font-semibold text-[#111827]">{feedback.title}</p>
              <p className="mt-1 text-[0.82rem] text-[#475569]">
                Answer:{" "}
                <span className="font-medium text-[#1e4d86]">{correctLabels(question).join(", ")}</span>
              </p>
              {question.explanation ? (
                <p className="mt-2 text-[0.82rem] leading-relaxed text-[#64748B]">
                  {question.explanation}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <GeoButton
              variant="dark"
              size="md"
              onClick={previous}
              disabled={index === 0}
              aria-label="Previous question"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.9} aria-hidden />
              Back
            </GeoButton>

            {!locked ? (
              <>
                <GeoButton
                  variant="solid"
                  size="md"
                  onClick={() => commit(false)}
                  disabled={!canCheck}
                >
                  <Check className="h-4 w-4" strokeWidth={2.1} aria-hidden />
                  Check answer
                </GeoButton>
                <GeoButton variant="ghost" size="md" onClick={() => commit(true)}>
                  <SkipForward className="h-4 w-4" strokeWidth={1.9} aria-hidden />
                  Skip
                </GeoButton>
              </>
            ) : (
              <GeoButton variant="solid" size="md" onClick={advance}>
                {isLast ? (
                  <>
                    <Flag className="h-4 w-4" strokeWidth={2} aria-hidden />
                    Finish quiz
                  </>
                ) : (
                  <>
                    Next question
                    <ArrowRight className="h-4 w-4" strokeWidth={1.9} aria-hidden />
                  </>
                )}
              </GeoButton>
            )}

            <p className="ml-auto hidden text-[0.72rem] text-foreground/50 sm:block">
              Keys 1–9 select · Enter confirms
            </p>
          </div>
        </div>

        {sidebar ? <aside className="space-y-4">{sidebar}</aside> : null}
      </div>

    </QuizLayout>
  );
}
