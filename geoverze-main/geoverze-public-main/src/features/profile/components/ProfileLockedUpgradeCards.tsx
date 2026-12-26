import { Link } from "@tanstack/react-router";
import { ArrowRight, Crown, Lock, Trophy, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from "react";

import creatorStudioArt from "@/assets/profile/upgrade-creator-studio.jpg";
import creatorStudioArtWebp from "@/assets/profile/upgrade-creator-studio.webp";
import multiplayerArt from "@/assets/profile/upgrade-multiplayer.jpg";
import multiplayerArtWebp from "@/assets/profile/upgrade-multiplayer.webp";
import tournamentsArt from "@/assets/profile/upgrade-tournaments.jpg";
import tournamentsArtWebp from "@/assets/profile/upgrade-tournaments.webp";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const LOCKED_FEATURES: {
  id: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  art: string;
  artWebp: string;
}[] = [
  {
    id: "tournaments",
    title: "Tournaments",
    subtitle: "Compete globally",
    icon: Trophy,
    art: tournamentsArt,
    artWebp: tournamentsArtWebp,
  },
  {
    id: "multiplayer",
    title: "Multiplayer",
    subtitle: "Play with friends",
    icon: Users,
    art: multiplayerArt,
    artWebp: multiplayerArtWebp,
  },
  {
    id: "creator-studio",
    title: "Creator Studio",
    subtitle: "Create & publish",
    icon: Crown,
    art: creatorStudioArt,
    artWebp: creatorStudioArtWebp,
  },
];

const DRAG_CLICK_THRESHOLD_PX = 6;

function UpgradeCard({
  feature,
  index,
  onNavigate,
}: {
  feature: (typeof LOCKED_FEATURES)[number];
  index: number;
  onNavigate: () => boolean;
}) {
  const Icon = feature.icon;

  return (
    <Link
      to="/pricing"
      role="listitem"
      className="profile-upgrade-card group"
      style={{ ["--upgrade-index" as string]: index }}
      aria-label={`${feature.title} — upgrade to unlock`}
      onClick={(e) => {
        if (onNavigate()) {
          e.preventDefault();
        }
      }}
    >
      <picture className="profile-upgrade-card-picture" aria-hidden="true">
        <source srcSet={feature.artWebp} type="image/webp" />
        <img
          src={feature.art}
          alt=""
          className="profile-upgrade-card-art"
          draggable={false}
          loading="lazy"
          decoding="async"
        />
      </picture>
      <span className="profile-upgrade-card-head">
        <span className="profile-upgrade-card-icon-wrap" aria-hidden="true">
          <Icon className="h-4 w-4" strokeWidth={1.5} />
        </span>
        <Lock className="profile-upgrade-card-lock h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
      </span>
      <span className="profile-upgrade-card-copy">
        <span className="profile-upgrade-card-title">{feature.title}</span>
        <span className="profile-upgrade-card-sub">{feature.subtitle}</span>
      </span>
      <span className="profile-upgrade-card-cta">
        Upgrade
        <ArrowRight className="h-3 w-3" strokeWidth={1.6} aria-hidden />
      </span>
    </Link>
  );
}

/** Locked upgrade cards — horizontal scroll strip with drag / swipe / trackpad. */
export function ProfileLockedUpgradeCards({ className }: { className?: string }) {
  const reducedMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    pointerId: -1,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const blockNextClickRef = useRef(false);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = viewportRef.current;
    if (!el) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
    el.classList.add("profile-upgrade-viewport--dragging");
  }, []);

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) >= DRAG_CLICK_THRESHOLD_PX) {
      drag.moved = true;
    }
    el.scrollLeft = drag.scrollLeft - dx;
  }, []);

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || drag.pointerId !== e.pointerId) return;
    if (drag.moved) {
      blockNextClickRef.current = true;
    }
    try {
      el.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
    el.classList.remove("profile-upgrade-viewport--dragging");
    dragRef.current.pointerId = -1;
  }, []);

  const onNavigate = useCallback(() => {
    if (blockNextClickRef.current) {
      blockNextClickRef.current = false;
      return true;
    }
    return false;
  }, []);

  const gridLayout = className?.includes("profile-upgrade-viewport--grid");

  return (
    <div
      ref={viewportRef}
      className={cn("profile-upgrade-viewport", className)}
      aria-label="Premium features"
      onPointerDown={gridLayout || reducedMotion ? undefined : onPointerDown}
      onPointerMove={gridLayout || reducedMotion ? undefined : onPointerMove}
      onPointerUp={gridLayout || reducedMotion ? undefined : endDrag}
      onPointerCancel={gridLayout || reducedMotion ? undefined : endDrag}
    >
      <div
        className={cn(
          "profile-upgrade-track",
          (reducedMotion || gridLayout) && "profile-upgrade-track--static",
          gridLayout && "profile-upgrade-track--grid",
        )}
        role="list"
      >
        {LOCKED_FEATURES.map((feature, index) => (
          <UpgradeCard key={feature.id} feature={feature} index={index} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}