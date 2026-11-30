import { languages, regions, topics } from "@/lib/catalog";
import {
  questionDifficulties,
  questionTypes,
  type QuestionRecord,
  type QuestionStatus,
} from "@/features/questions/types";

export const questionRegions = regions;
export const questionLanguages = languages;
export const questionTopics = topics;

export interface QuestionStatsSummary {
  total: number;
  published: number;
  draft: number;
  archived: number;
  averageUsage: number;
  typeCounts: { label: string; count: number }[];
  difficultyCounts: { label: string; count: number }[];
}

export function summarizeQuestions(list: QuestionRecord[]): QuestionStatsSummary {
  const byStatus = (status: QuestionStatus) => list.filter((q) => q.status === status).length;
  return {
    total: list.length,
    published: byStatus("published"),
    draft: byStatus("draft"),
    archived: byStatus("archived"),
    averageUsage: list.length
      ? Math.round(list.reduce((sum, q) => sum + q.usageCount, 0) / list.length)
      : 0,
    typeCounts: questionTypes.map((type) => ({
      label: type,
      count: list.filter((q) => q.type === type).length,
    })),
    difficultyCounts: questionDifficulties.map((difficulty) => ({
      label: difficulty,
      count: list.filter((q) => q.difficulty === difficulty).length,
    })),
  };
}

export function toChartSeries(counts: { label: string; count: number }[]) {
  const max = Math.max(1, ...counts.map((entry) => entry.count));
  return {
    labels: counts.map((entry) => entry.label),
    series: counts.map((entry) => Math.round((entry.count / max) * 100)),
  };
}
