import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

export interface SectionNavItem {
  to: string;
  label: string;
  exact?: boolean | undefined;
}

export function SectionNav({
  ariaLabel,
  items,
  className,
}: {
  ariaLabel: string;
  items: readonly SectionNavItem[];
  className?: string | undefined;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "admin-section-nav -mx-1 flex gap-1 overflow-x-auto border-b border-border px-1 pb-2",
        className,
      )}
    >
      {items.map((section) => (
        <Link
          key={section.to}
          to={section.to}
          activeOptions={{ exact: section.exact ?? false }}
          className={cn(
            "admin-touch-target shrink-0 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground",
          )}
          activeProps={{ className: "bg-muted font-medium text-foreground" }}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}
