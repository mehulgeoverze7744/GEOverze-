import { quizCategories } from "@/lib/catalog";
import {
  quizDifficulties,
  type QuizDifficulty,
  type QuizRecord,
  type QuizStatus,
} from "@/features/quizzes/types";

export function quizCreatorsFrom(list: QuizRecord[]): string[] {
  return [...new Set(list.map((quiz) => quiz.creator).filter(Boolean))].sort();
}

export interface QuizStatsSummary {
  total: number;
  published: number;
  draft: number;
  archived: number;
  totalQuestions: number;
  averageDifficulty: string;
  mostPlayed: QuizRecord | undefined;
  highestRated: QuizRecord | undefined;
}

const difficultyWeight: Record<QuizDifficulty, number> = { Easy: 1, Medium: 2, Hard: 3, Expert: 4 };

export function summarizeQuizzes(list: QuizRecord[]): QuizStatsSummary {
  const byStatus = (status: QuizStatus) => list.filter((quiz) => quiz.status === status).length;
  const weight = list.length
    ? list.reduce((sum, quiz) => sum + difficultyWeight[quiz.difficulty], 0) / list.length
    : 0;
  const averageDifficulty =
    (quizDifficulties.find((level) => difficultyWeight[level] === Math.round(weight)) ?? "Medium") +
    ` (${weight.toFixed(1)}/4)`;

  return {
    total: list.length,
    published: byStatus("published"),
    draft: byStatus("draft"),
    archived: byStatus("archived"),
    totalQuestions: list.reduce((sum, quiz) => sum + quiz.questionCount, 0),
    averageDifficulty,
    mostPlayed: [...list].sort((a, b) => b.plays - a.plays)[0],
    highestRated: [...list].sort((a, b) => b.rating - a.rating)[0],
  };
}

export function quizCategorySeries(list: QuizRecord[]) {
  const counts = quizCategories.map(
    (category) => list.filter((quiz) => quiz.category === category).length,
  );
  const max = Math.max(1, ...counts);
  return {
    labels: quizCategories,
    series: counts.map((value) => Math.round((value / max) * 100)),
  };
}

export function quizPlaysSeries(list: QuizRecord[]) {
  const totals = Array.from({ length: 12 }, (_, month) =>
    list.reduce((sum, quiz) => sum + (quiz.playsSeries[month] ?? 0), 0),
  );
  const max = Math.max(1, ...totals);
  return totals.map((value) => Math.round((value / max) * 100));
}

export function quizDifficultySeries(list: QuizRecord[]) {
  const counts = quizDifficulties.map(
    (level) => list.filter((quiz) => quiz.difficulty === level).length,
  );
  const max = Math.max(1, ...counts);
  return {
    labels: quizDifficulties.map((level, i) => `${level} (${counts[i]})`),
    series: counts.map((value) => Math.round((value / max) * 100)),
  };
}
