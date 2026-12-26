import { lazy, Suspense } from "react";

import { SkeletonBlock } from "@/components/shared";
import { QUESTION_TYPE_LABEL, type Choice, type QuizQuestion } from "../data/types";
import { lifelineCorrectOptionId } from "../lib/emojiLifeline";
import { EmojiLifelineTypeInput } from "./EmojiLifelineTypeInput";
import { EmojiSmartLifelineCard } from "./EmojiSmartLifelineCard";
import { MultipleChoiceQuestion } from "./questions/MultipleChoiceQuestion";
import { SingleChoiceQuestion } from "./questions/SingleChoiceQuestion";
import { TrueFalseQuestion } from "./questions/TrueFalseQuestion";
import { TypeAnswerQuestion } from "./questions/TypeAnswerQuestion";
import { QuestionMediaView } from "./QuestionMediaView";
import type { QuestionViewProps } from "./questionView";

const ImageSelectQuestion = lazy(() =>
  import("./questions/ImageSelectQuestion").then((m) => ({ default: m.ImageSelectQuestion })),
);
const MapSelectQuestion = lazy(() =>
  import("./questions/MapSelectQuestion").then((m) => ({ default: m.MapSelectQuestion })),
);
const OrderQuestion = lazy(() =>
  import("./questions/OrderQuestion").then((m) => ({ default: m.OrderQuestion })),
);
const DragDropQuestion = lazy(() =>
  import("./questions/DragDropQuestion").then((m) => ({ default: m.DragDropQuestion })),
);

/**
 * The single switch in the engine.
 *
 * Screens hand a question here and never care what subject or format it is.
 */
export type EmojiLifelineUiState = {
  revealed: boolean;
  activating: boolean;
  credits: number | null;
  signedIn: boolean;
  shuffledOptions: Choice[] | null;
  onReveal: () => void;
  /** Guided mode: options are already free — never show the paid prompt. */
  hidePaidPrompt?: boolean;
  /** Challenge / legacy emoji: keep the type-in field even before reveal. */
  showTypeInput?: boolean;
};

export function QuestionRenderer({
  question,
  value,
  locked,
  onSelect,
  quizId,
  emojiLifeline,
}: QuestionViewProps & { quizId?: string; emojiLifeline?: EmojiLifelineUiState | null }) {
  const compatible =
    question.type === "single" || question.type === "typed" || question.type === "image";

  const renderRevealedOptions = (options: Choice[]) => {
    if (question.type === "image") {
      return (
        <ImageSelectQuestion
          question={{ ...question, options }}
          value={value}
          locked={locked}
          onSelect={onSelect}
        />
      );
    }
    return (
      <SingleChoiceQuestion
        question={
          question.type === "single"
            ? { ...question, options }
            : {
                ...question,
                type: "single" as const,
                options,
                answerId: lifelineCorrectOptionId(options, question),
              }
        }
        value={value}
        locked={locked}
        onSelect={onSelect}
      />
    );
  };

  const renderAnswers = () => {
    if (emojiLifeline && compatible) {
      const options = emojiLifeline.shuffledOptions;
      const showType = Boolean(emojiLifeline.showTypeInput);
      const showCard = !emojiLifeline.hidePaidPrompt;
      const showOptions =
        emojiLifeline.revealed && options && options.length > 0;

      if (emojiLifeline.hidePaidPrompt && showOptions) {
        return (
          <Suspense fallback={<SkeletonBlock className="h-40 w-full rounded-2xl" />}>
            <div className="space-y-4">{renderRevealedOptions(options)}</div>
          </Suspense>
        );
      }

      return (
        <Suspense fallback={<SkeletonBlock className="h-40 w-full rounded-2xl" />}>
        <div className="space-y-4">
          {showType ? (
            <EmojiLifelineTypeInput
              question={question}
              value={value}
              locked={locked}
              onSelect={onSelect}
              optionsRevealed={emojiLifeline.revealed}
              lifelineOptions={options ?? []}
            />
          ) : null}
          {showCard ? (
            <EmojiSmartLifelineCard
              credits={emojiLifeline.credits}
              signedIn={emojiLifeline.signedIn}
              revealed={emojiLifeline.revealed}
              activating={emojiLifeline.activating}
              onReveal={emojiLifeline.onReveal}
            />
          ) : null}
          {showOptions ? <div className="pt-1">{renderRevealedOptions(options)}</div> : null}
        </div>
        </Suspense>
      );
    }

    return (
      <Suspense fallback={<SkeletonBlock className="h-40 w-full rounded-2xl" />}>
        {question.type === "single" ? (
          <SingleChoiceQuestion
            question={question}
            value={value}
            locked={locked}
            onSelect={onSelect}
          />
        ) : question.type === "multiple" ? (
          <MultipleChoiceQuestion
            question={question}
            value={value}
            locked={locked}
            onSelect={onSelect}
          />
        ) : question.type === "boolean" ? (
          <TrueFalseQuestion
            question={question}
            value={value}
            locked={locked}
            onSelect={onSelect}
          />
        ) : question.type === "image" ? (
          <ImageSelectQuestion
            question={question}
            value={value}
            locked={locked}
            onSelect={onSelect}
          />
        ) : question.type === "map" ? (
          <MapSelectQuestion
            question={question}
            value={value}
            locked={locked}
            onSelect={onSelect}
          />
        ) : question.type === "typed" ? (
          <TypeAnswerQuestion
            question={question}
            value={value}
            locked={locked}
            onSelect={onSelect}
          />
        ) : question.type === "order" ? (
          <OrderQuestion question={question} value={value} locked={locked} onSelect={onSelect} />
        ) : (
          <DragDropQuestion question={question} value={value} locked={locked} onSelect={onSelect} />
        )}
      </Suspense>
    );
  };

  return (
    <div className="rounded-[1.75rem] border border-[#E2E8F0] bg-white p-5 shadow-[0_18px_40px_-28px_rgb(15_23_42_/_0.45)] sm:p-8">
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#2b74c4]">
        {QUESTION_TYPE_LABEL[question.type]}
      </p>
      <h1 className="mt-3 text-[1.4rem] font-semibold leading-snug tracking-tight text-[#111827] sm:text-[1.75rem]">
        {question.prompt}
      </h1>

      {question.media ? (
        <div className="mt-6">
          <QuestionMediaView media={question.media} quizId={quizId} hideAnswerClues={!locked} />
        </div>
      ) : null}

      <div className="mt-6">{renderAnswers()}</div>
    </div>
  );
}

export type { QuizQuestion };
