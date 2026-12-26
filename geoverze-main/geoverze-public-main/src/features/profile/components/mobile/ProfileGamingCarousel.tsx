import { Link } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import { ArrowRight, Crown, Lock, Swords, Trophy, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from "react";

import creatorStudioArt from "@/assets/profile/upgrade-creator-studio.jpg";
import creatorStudioArtWebp from "@/assets/profile/upgrade-creator-studio.webp";
import multiplayerArt from "@/assets/profile/upgrade-multiplayer.jpg";
import multiplayerArtWebp from "@/assets/profile/upgrade-multiplayer.webp";
import tournamentsArt from "@/assets/profile/upgrade-tournaments.jpg";
import tournamentsArtWebp from "@/assets/profile/upgrade-tournaments.webp";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type GamingFeature = {
  id: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  art: string;
  artWebp: string;
  to: NonNullable<LinkProps["to"]>;
  locked?: boolean;
  cta?: string;
};

const GAMING_FEATURES: GamingFeature[] = [
  {
    id: "pvp",
    title: "PvP",
    subtitle: "Private duels",
    icon: Swords,
    art: tournamentsArt,
    artWebp: tournamentsArtWebp,
    to: "/ggaming/pvp",
    cta: "Play",
  },
  {
    id: "multiplayer",
    title: "Multiplayer",
    subtitle: "Room codes",
    icon: Users,
    art: multiplayerArt,
    artWebp: multiplayerArtWebp,
    to: "/ggaming/multiplayer",
    cta: "Join",
  },
  {
    id: "tournaments",
    title: "Tournaments",
    subtitle: "Seasonal ladders",
    icon: Trophy,
    art: tournamentsArt,
    artWebp: tournamentsArtWebp,
    to: "/pricing",
    locked: true,
    cta: "Upgrade",
  },
  {
    id: "creator-studio",
    title: "Creator Studio",
    subtitle: "Publish quizzes",
    icon: Crown,
    art: creatorStudioArt,
    artWebp: creatorStudioArtWebp,
    to: "/pricing",
    locked: true,
    cta: "Upgrade",
  },
];

const DRAG_CLICK_THRESHOLD_PX = 6;

function GamingCard({
  feature,
  onNavigate,
}: {
  feature: GamingFeature;
  onNavigate: () => boolean;
}) {
  const Icon = feature.icon;
  const cta = feature.cta ?? (feature.locked ? "Upgrade" : "Open");

  return (
    <Link
      to={feature.to}
      role="listitem"
      className="profile-gaming-card"
      aria-label={`${feature.title} — ${feature.subtitle}`}
      onClick={(e) => {
        if (onNavigate()) e.preventDefault();
      }}
    >
      <picture className="profile-gaming-card-picture" aria-hidden="true">
        <source srcSet={feature.artWebp} type="image/webp" />
        <img
          src={feature.art}
          alt=""
          className="profile-gaming-card-art"
          loading="lazy"
          decoding="async"
        />
      </picture>
      <span className="profile-gaming-card-scrim" aria-hidden />
      <span className="profile-gaming-card-head">
        <span className="profile-gaming-card-icon-wrap" aria-hidden="true">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
        </span>
        {feature.locked ? (
          <Lock className="h-3 w-3 text-white/80" strokeWidth={1.5} aria-hidden />
        ) : null}
      </span>
      <span className="profile-gaming-card-copy">
        <span className="profile-gaming-card-title">{feature.title}</span>
        <span className="profile-gaming-card-sub">{feature.subtitle}</span>
      </span>
      <span className="profile-gaming-card-cta">
        {cta}
        <ArrowRight className="h-3 w-3" strokeWidth={1.6} aria-hidden />
      </span>
    </Link>
  );
}

/** Horizontal gaming feature carousel — mobile-optimized, no page overflow. */
export function ProfileGamingCarousel() {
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
    el.classList.add("profile-gaming-viewport--dragging");
  }, []);

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) >= DRAG_CLICK_THRESHOLD_PX) drag.moved = true;
    el.scrollLeft = drag.scrollLeft - dx;
  }, []);

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    const drag = dragRef.current;
    if (!el || drag.pointerId !== e.pointerId) return;
    if (drag.moved) blockNextClickRef.current = true;
    try {
      el.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    el.classList.remove("profile-gaming-viewport--dragging");
    dragRef.current.pointerId = -1;
  }, []);

  const onNavigate = useCallback(() => {
    if (blockNextClickRef.current) {
      blockNextClickRef.current = false;
      return true;
    }
    return false;
  }, []);

  return (
    <section aria-labelledby="profile-gaming-heading">
      <h2
        id="profile-gaming-heading"
        className="profile-mobile-section-title profile-mobile-section-title--inset"
      >
        Your gaming
      </h2>
      <div
        ref={viewportRef}
        className="profile-gaming-viewport"
        onPointerDown={reducedMotion ? undefined : onPointerDown}
        onPointerMove={reducedMotion ? undefined : onPointerMove}
        onPointerUp={reducedMotion ? undefined : endDrag}
        onPointerCancel={reducedMotion ? undefined : endDrag}
      >
        <div className="profile-gaming-track" role="list">
          {GAMING_FEATURES.map((feature) => (
            <GamingCard key={feature.id} feature={feature} onNavigate={onNavigate} />
          ))}
        </div>
      </div>
    </section>
  );
}
