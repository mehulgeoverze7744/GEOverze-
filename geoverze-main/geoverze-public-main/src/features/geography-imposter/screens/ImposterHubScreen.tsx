import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Eye,
  Fingerprint,
  KeyRound,
  MapPin,
  MessageSquare,
  Search,
  Shield,
  Trophy,
  Users,
  Vote,
} from "lucide-react";

import { PageShell } from "@/components/layout/PageShell";
import { AnimatedSection, GeoButton, SectionContainer } from "@/components/shared";
import { SessionHero } from "@/features/play/components/SessionHero";
import { thumbnailForGameType } from "@/features/play/data/sessionArtwork";
import { cn } from "@/lib/utils";
import { selectUser, useAuthStore } from "@/stores/authStore";

import { GEOSUS_PLAY_CREATE, GEOSUS_PLAY_JOIN } from "../geosusPaths";
import { geosus } from "../geosusTheme";

const HOW_IT_WORKS = [
  {
    title: "Secret Words",
    icon: Eye,
    body: "Each player secretly receives a word — pizza, a penguin, Paris, a robot, or something weirder. Everyone gets the same one except the imposter, who gets a related but different word.",
  },
  {
    title: "Give Your Clue",
    icon: MessageSquare,
    body: "Over 3 rounds, each player gives one spoken clue hinting at their word without saying it directly.",
  },
  {
    title: "Read the Room",
    icon: Users,
    body: "After each round, discuss who gave suspiciously vague or slightly off clues.",
  },
  {
    title: "Spot the imposter",
    icon: Vote,
    body: "After round 3, everyone votes for who they think is the imposter.",
  },
  {
    title: "Win or Escape",
    icon: Trophy,
    body: "Regular players score points for identifying the imposter; the imposter scores if they escape!",
  },
] as const;

const STATUS_STRIP = [
  { icon: Fingerprint, label: "3 Rounds" },
  { icon: Shield, label: "Social Deduction" },
  { icon: MapPin, label: "Geography-based" },
  { icon: KeyRound, label: "Room Code Multiplayer" },
] as const;

function ModeCard({
  to,
  icon: Icon,
  badge,
  title,
  description,
  action,
}: {
  to: typeof GEOSUS_PLAY_CREATE | typeof GEOSUS_PLAY_JOIN;
  icon: typeof Shield;
  badge: string;
  title: string;
  description: string;
  action: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        geosus.cardLg,
        "group/card block h-full p-6",
        "transition-[transform,box-shadow,border-color] duration-200 motion-reduce:transition-none",
        "hover:-translate-y-0.5 hover:border-[#2563EB]/25 hover:shadow-md motion-reduce:hover:translate-y-0",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={geosus.iconTile}>
          <Icon className="h-6 w-6 text-[#2563EB]" strokeWidth={1.7} aria-hidden />
        </div>
        <span className={geosus.chip}>{badge}</span>
      </div>
      <h2 className={cn("mt-5 text-[1.15rem] font-semibold tracking-tight", geosus.text)}>
        {title}
      </h2>
      <p className={cn("mt-2 text-[0.82rem] leading-relaxed", geosus.muted)}>{description}</p>
      <span className="mt-5 inline-flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
        {action}
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover/card:translate-x-0.5 motion-reduce:group-hover/card:translate-x-0"
          strokeWidth={2.2}
          aria-hidden
        />
      </span>
    </Link>
  );
}

/** /play/geosus — entry hub with Create / Join cards. */
export function ImposterHubScreen() {
  const user = useAuthStore(selectUser);

  return (
    <PageShell>
      <SectionContainer size="wide" className="pt-6 pb-[var(--space-section-sm)]">
        <AnimatedSection>
          <Link to="/ggaming" className={geosus.link}>
            ← Let&apos;s Play
          </Link>

          <section
            className={cn(
              geosus.cardLg,
              "relative mt-5 overflow-hidden",
            )}
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.38]">
              <SessionHero
                thumbnail={thumbnailForGameType("geography-imposter")}
                className="h-full min-h-[18rem] sm:min-h-[20rem] [&_img]:object-right"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white from-40% via-white/90 to-white/45 sm:from-45%" />
            <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(11rem,16rem)] lg:items-end lg:p-10">
              <div className="min-w-0">
                <span className={geosus.chip}>Social deduction</span>
                <h1
                  className={cn(
                    "mt-4 text-[clamp(2.4rem,6vw,4.1rem)] font-semibold tracking-tight",
                    geosus.text,
                  )}
                >
                  GeoSus
                </h1>
                <p className="mt-2 text-[0.78rem] font-semibold uppercase tracking-[0.2em] text-[#2563EB]">
                  Trust the clues. Question everyone.
                </p>
                <p className={cn("mt-4 max-w-xl text-[0.95rem] leading-relaxed", geosus.muted)}>
                  One player gets a different word. Everyone gives clues. Can you spot the imposter
                  before they escape?
                </p>
              </div>
              <div
                className="hidden overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm lg:block"
                aria-hidden
              >
                <SessionHero
                  thumbnail={thumbnailForGameType("geography-imposter")}
                  className="h-36"
                />
              </div>
            </div>
          </section>
        </AnimatedSection>

        <AnimatedSection className="mt-5">
          <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {STATUS_STRIP.map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 shadow-sm"
              >
                <item.icon
                  className="h-3.5 w-3.5 shrink-0 text-[#2563EB]"
                  strokeWidth={1.8}
                  aria-hidden
                />
                <span className={cn("text-[0.62rem] font-semibold uppercase tracking-[0.14em]", geosus.muted)}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </AnimatedSection>

        <AnimatedSection className="mt-8">
          {user ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <ModeCard
                to={GEOSUS_PLAY_CREATE}
                icon={Shield}
                badge="Host"
                title="Create a Room"
                description="Choose the category, difficulty, and player limit. Get a room code to share with friends."
                action="Create room"
              />
              <ModeCard
                to={GEOSUS_PLAY_JOIN}
                icon={Users}
                badge="Join friends"
                title="Join a Room"
                description="Have a 6-character room code? Enter it here to jump straight into the lobby."
                action="Enter code"
              />
            </div>
          ) : (
            <div className={cn(geosus.cardLg, "px-6 py-8 text-center sm:px-10")}>
              <Search className="mx-auto h-10 w-10 text-[#2563EB]/80" strokeWidth={1.5} aria-hidden />
              <h2 className={cn("mt-4 text-xl font-semibold", geosus.text)}>Sign in to play</h2>
              <p className={cn("mx-auto mt-2 max-w-md text-[0.88rem]", geosus.muted)}>
                GeoSus is a live multiplayer game. Please sign in to create or join a room.
              </p>
              <GeoButton asChild variant="solid" size="lg" className="mt-6">
                <Link to="/auth/login">Sign in</Link>
              </GeoButton>
            </div>
          )}
        </AnimatedSection>

        <AnimatedSection className="mt-8">
          <section className={cn(geosus.cardLg, "p-5 sm:p-7")} aria-labelledby="geosus-rules">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              Game guide
            </p>
            <h2
              id="geosus-rules"
              className={cn("mt-2 text-[1.35rem] font-semibold tracking-tight", geosus.text)}
            >
              GeoSus Rules
            </h2>
            <ol className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              {HOW_IT_WORKS.map((step, i) => (
                <li
                  key={step.title}
                  className="relative rounded-2xl border border-[#E5E7EB] bg-[#F5F6F7] p-4 transition-colors hover:border-[#2563EB]/25 hover:bg-white"
                >
                  {i < HOW_IT_WORKS.length - 1 ? (
                    <span
                      aria-hidden
                      className="absolute right-[-0.4rem] top-8 hidden h-px w-3 bg-[#2563EB]/25 xl:block"
                    />
                  ) : null}
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 place-items-center rounded-full border border-[#2563EB]/30 bg-[#2563EB]/10 text-[0.7rem] font-bold text-[#2563EB]">
                      {i + 1}
                    </span>
                    <step.icon className="h-4 w-4 text-[#2563EB]" strokeWidth={1.8} aria-hidden />
                  </div>
                  <h3 className={cn("mt-3 text-[0.92rem] font-semibold", geosus.text)}>
                    {step.title}
                  </h3>
                  <p className={cn("mt-1.5 text-[0.78rem] leading-relaxed", geosus.muted)}>
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </AnimatedSection>
      </SectionContainer>
    </PageShell>
  );
}