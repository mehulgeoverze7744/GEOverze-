import { BarChart3 } from "lucide-react";
import type { ReactNode } from "react";

import { Widget, type WidgetState } from "@/components/shared/widget";
import { cn } from "@/lib/utils";

export interface ChartCardProps {
  title: string;
  description?: string | undefined;
  /** Normalized 0-100 series. Empty or all-zero series show an empty state. */
  series?: number[] | undefined;
  labels?: string[] | undefined;
  height?: number | undefined;
  state?: WidgetState | undefined;
  action?: ReactNode | undefined;
  footnote?: string | undefined;
  onRetry?: (() => void) | undefined;
  className?: string | undefined;
  children?: ReactNode | undefined;
}

export function ChartCard({
  title,
  description,
  series = [],
  labels,
  height = 200,
  state = "ready",
  action,
  footnote,
  onRetry,
  className,
  children,
}: ChartCardProps) {
  const hasSeries = series.some((value) => value > 0);
  const chartMinHeight = `max(9rem, ${height}px)`;

  return (
    <Widget
      title={title}
      description={description}
      state={state}
      onRetry={onRetry}
      bodyMinHeight={height + 40}
      className={className}
      action={action ?? <BarChart3 className="size-4 text-muted-foreground" aria-hidden="true" />}
    >
      {children ?? (
        <>
          {hasSeries ? (
            <div
              className="flex min-h-36 items-end gap-0.5 overflow-x-auto pb-1 sm:gap-1.5 sm:min-h-0"
              style={{ height: `clamp(9rem, 32vw, ${height}px)` }}
              role="img"
              aria-label={`${title} chart`}
            >
              {series.map((value, index) => (
                <div
                  key={index}
                  className="flex h-full min-w-[0.65rem] flex-1 flex-col justify-end gap-1 sm:min-w-0"
                >
                  <div
                    className="rounded-t-sm bg-primary/25 transition-colors hover:bg-primary/45"
                    style={{ height: `${value}%` }}
                  />
                  {labels?.[index] && (
                    <span className="truncate text-center text-[9px] text-muted-foreground sm:text-[10px]">
                      {labels[index]}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p
              className="flex min-h-36 items-center text-sm text-muted-foreground sm:min-h-0"
              style={{ minHeight: chartMinHeight }}
            >
              No data available yet.
            </p>
          )}
          {footnote && hasSeries ? (
            <p className={cn("mt-3 text-xs text-muted-foreground")}>{footnote}</p>
          ) : null}
        </>
      )}
    </Widget>
  );
}
