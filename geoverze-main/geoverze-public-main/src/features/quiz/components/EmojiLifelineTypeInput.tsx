import { Check, CornerDownLeft, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import type { QuizQuestion } from "../data/types";
import type { QuestionViewProps } from "./questionView";
import { gradeEmojiLifelineAnswer } from "../lib/emojiLifeline";
import type { Choice } from "../data/types";

type EmojiLifelineTypeInputProps = QuestionViewProps & {
  question: Extract<QuizQuestion, { type: "single" | "typed" | "image" }>;
  optionsRevealed: boolean;
  lifelineOptions: Choice[];
};

/** Text field for emoji quizzes before or alongside revealed multiple choice. */
export function EmojiLifelineTypeInput({
  question,
  value,
  locked,
  onSelect,
  optionsRevealed,
  lifelineOptions,
}: EmojiLifelineTypeInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const displayValue =
    value?.[0] && lifelineOptions.some((o) => o.id === value[0])
      ? ""
      : (value?.[0] ?? "");
  const graded = locked
    ? gradeEmojiLifelineAnswer(question, value, optionsRevealed, lifelineOptions)
    : null;

  useEffect(() => {
    if (!locked) ref.current?.focus();
  }, [locked, question.id]);

  return (
    <div>
      <label htmlFor={`emoji-typed-${question.id}`} className="sr-only">
        Your answer
      </label>
      <div
        className={cn(
          "flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors motion-snap",
          graded === true
            ? "border-[#16A34A]/50 bg-[#F0FDF4]"
            : graded === false
              ? "border-[#DC2626]/40 bg-[#FEF2F2]"
              : "border-[#E5E7EB] bg-[#F8FAFC] focus-within:border-[#2563EB]",
        )}
      >
        <input
          id={`emoji-typed-${question.id}`}
          ref={ref}
          type="text"
          value={displayValue}
          disabled={locked}
          autoComplete="off"
          placeholder="Type your answer"
          onChange={(e) => onSelect([e.target.value])}
          className="min-h-11 w-full bg-transparent text-[1rem] text-[#171717] outline-none placeholder:text-[#667085]/60 disabled:opacity-80"
        />
        {graded === true ? (
          <Check className="h-5 w-5 shrink-0 text-[#16A34A]" aria-hidden />
        ) : graded === false ? (
          <X className="h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden />
        ) : (
          <CornerDownLeft className="h-4 w-4 shrink-0 text-[#667085]" aria-hidden />
        )}
      </div>
      {!locked ? (
        <p className="mt-2 text-[0.75rem] text-[#667085]">
          Spelling is forgiving — press Enter or use Check answer to submit.
        </p>
      ) : null}
    </div>
  );
}