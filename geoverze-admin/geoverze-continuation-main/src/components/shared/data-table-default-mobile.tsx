import type { ReactNode } from "react";

import type { DataTableColumn } from "@/components/shared/data-table";
import { Highlight } from "@/components/shared/highlight";
import { cn } from "@/lib/utils";

export function DefaultMobileDataCard<T>({
  row,
  columns,
  highlight,
}: {
  row: T;
  columns: DataTableColumn<T>[];
  highlight?: string | undefined;
}) {
  const visible = columns.filter((column) => !column.defaultHidden);
  const primary = visible[0];
  const secondary = visible[1];
  const rest = visible.slice(2);

  return (
    <div className="space-y-2 text-left">
      {primary ? (
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm font-medium text-foreground">
            {renderCell(row, primary, highlight)}
          </p>
        </div>
      ) : null}
      {secondary ? (
        <p className="text-xs text-muted-foreground">{renderCell(row, secondary, highlight)}</p>
      ) : null}
      {rest.length > 0 ? (
        <details className="group text-xs text-muted-foreground">
          <summary className="cursor-pointer list-none py-1 font-medium text-foreground/80 marker:hidden [&::-webkit-details-marker]:hidden">
            <span className="underline decoration-border underline-offset-2 group-open:hidden">
              More details
            </span>
            <span className="hidden underline decoration-border underline-offset-2 group-open:inline">
              Hide details
            </span>
          </summary>
          <dl className="mt-1 space-y-1.5 border-t border-border pt-2">
            {rest.map((column) => (
              <div key={column.id} className="flex gap-2">
                <dt className="w-24 shrink-0 text-muted-foreground">{column.header}</dt>
                <dd
                  className={cn(
                    "min-w-0 flex-1 text-foreground",
                    column.align === "right" && "text-right",
                  )}
                >
                  {renderCell(row, column, highlight)}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}
    </div>
  );
}

function renderCell<T>(
  row: T,
  column: DataTableColumn<T>,
  highlight?: string | undefined,
): ReactNode {
  if (column.cell) return column.cell(row);
  return <Highlight text={String(column.accessor(row))} query={highlight} />;
}
