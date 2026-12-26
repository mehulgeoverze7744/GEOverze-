import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

const DESKTOP_BIO_CLAMP_CHARS = 140;

/** Desktop profile bio with optional expand for long copy. */
export function ProfileBio({ bio, className }: { bio: string; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = useMemo(() => bio.trim().length > DESKTOP_BIO_CLAMP_CHARS, [bio]);

  return (
    <div className={cn("profile-bio-block", className)}>
      <p
        className={cn(
          "profile-bio profile-hero-bio",
          long && !expanded && "profile-hero-bio--clamp",
        )}
      >
        {bio}
      </p>
      {long ? (
        <button
          type="button"
          className="profile-bio-expand"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}