import type { ModerationCase } from "@/features/moderation/types";

export interface ModerationSummary {
  total: number;
  open: number;
  escalated: number;
  critical: number;
  appeals: number;
  resolved: number;
}

export function summarizeCases(cases: ModerationCase[]): ModerationSummary {
  return {
    total: cases.length,
    open: cases.filter((c) => c.status === "open" || c.status === "investigating").length,
    escalated: cases.filter((c) => c.status === "escalated").length,
    critical: cases.filter((c) => c.priority === "Critical").length,
    appeals: cases.filter((c) => c.appealOpen).length,
    resolved: cases.filter((c) => c.status === "resolved").length,
  };
}
