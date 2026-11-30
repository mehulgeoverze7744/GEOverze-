export const DATE_PRESETS = ["today", "7d", "30d", "90d", "custom"] as const;
export type DatePreset = (typeof DATE_PRESETS)[number];

export type DateRange = {
  from: Date;
  to: Date;
  preset: DatePreset;
};

const DAY_MS = 86_400_000;

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Inclusive start, exclusive end. */
export function resolveDateRange(
  preset: DatePreset,
  now = new Date(),
  customFrom?: string,
  customTo?: string,
): DateRange {
  const end = now;
  if (preset === "custom") {
    const from = customFrom ? startOfUtcDay(new Date(customFrom)) : startOfUtcDay(new Date(end.getTime() - 30 * DAY_MS));
    const toInput = customTo ? startOfUtcDay(new Date(customTo)) : startOfUtcDay(end);
    const to = new Date(toInput.getTime() + DAY_MS);
    return { from, to: to > end ? end : to, preset };
  }
  if (preset === "today") {
    return { from: startOfUtcDay(end), to: end, preset };
  }
  const days = preset === "7d" ? 7 : preset === "90d" ? 90 : 30;
  return { from: new Date(end.getTime() - days * DAY_MS), to: end, preset };
}

export function rangeLabel(range: DateRange): string {
  if (range.preset === "today") return "Today";
  if (range.preset === "7d") return "Last 7 days";
  if (range.preset === "30d") return "Last 30 days";
  if (range.preset === "90d") return "Last 90 days";
  return `${range.from.toISOString().slice(0, 10)} → ${range.to.toISOString().slice(0, 10)}`;
}

export function toRpcRange(range: DateRange): { _from: string; _to: string } {
  return { _from: range.from.toISOString(), _to: range.to.toISOString() };
}
