import { DATE_PRESETS, rangeLabel, type DatePreset, type DateRange } from "./dateRange";

const PRESET_LABEL: Record<Exclude<DatePreset, "custom">, string> = {
  today: "Today",
  "7d": "7d",
  "30d": "30d",
  "90d": "90d",
};

export function DateRangeFilter({
  range,
  customFrom,
  customTo,
  onPreset,
  onCustomFrom,
  onCustomTo,
}: {
  range: DateRange;
  customFrom: string;
  customTo: string;
  onPreset: (preset: DatePreset) => void;
  onCustomFrom: (value: string) => void;
  onCustomTo: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="sr-only">{rangeLabel(range)}</p>
      {DATE_PRESETS.filter((preset) => preset !== "custom").map((preset) => (
        <button
          key={preset}
          type="button"
          onClick={() => onPreset(preset)}
          className={
            range.preset === preset
              ? "admin-touch-target rounded-full border border-foreground bg-foreground px-3 text-[11px] font-medium text-background"
              : "admin-touch-target rounded-full border border-border px-3 text-[11px] text-muted-foreground hover:border-foreground/40 hover:text-foreground"
          }
        >
          {PRESET_LABEL[preset]}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPreset("custom")}
        className={
          range.preset === "custom"
            ? "admin-touch-target rounded-full border border-foreground bg-foreground px-3 text-[11px] font-medium text-background"
            : "admin-touch-target rounded-full border border-border px-3 text-[11px] text-muted-foreground hover:border-foreground/40 hover:text-foreground"
        }
      >
        Custom
      </button>
      {range.preset === "custom" ? (
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <input
            type="date"
            value={customFrom}
            onChange={(event) => onCustomFrom(event.target.value)}
            className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
            aria-label="Range start"
          />
          <span>to</span>
          <input
            type="date"
            value={customTo}
            onChange={(event) => onCustomTo(event.target.value)}
            className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
            aria-label="Range end"
          />
        </div>
      ) : null}
    </div>
  );
}
