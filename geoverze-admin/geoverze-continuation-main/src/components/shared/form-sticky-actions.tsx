import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Pins primary form actions above the mobile keyboard / home indicator. */
export function FormStickyActions({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        "admin-form-sticky-actions flex flex-col gap-2 sm:flex-row sm:justify-end",
        className,
      )}
    >
      {children}
    </div>
  );
}
