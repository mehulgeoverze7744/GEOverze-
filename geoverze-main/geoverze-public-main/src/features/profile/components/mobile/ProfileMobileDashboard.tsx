import { Link } from "@tanstack/react-router";
import { Flag, Pencil, Receipt, Settings2 } from "lucide-react";

import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { UserAvatar } from "@/features/auth/components/UserAvatar";
import { useDashboardQuizAttempts } from "@/features/dashboard/hooks/useDashboardQuizAttempts";
import { useLibrarySubscriptionTier } from "@/features/library/hooks/useLibrarySubscriptionTier";
import { libraryTierLabel } from "@/features/library/lib/access-tier";
import { useExplorerAnalytics } from "@/features/profile/lib/explorerAnalytics";
import { formatJoinDate, useProfile } from "@/features/profile/lib/useProfile";
import { useCreditHistory } from "@/features/progression/hooks/useCreditHistory";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";
import { useAccountPlayer } from "@/lib/account/useAccountData";
import { cn } from "@/lib/utils";

import { ProfileGamingCarousel } from "./ProfileGamingCarousel";
import "../../styles/profile-mobile.css";

function ProfileMobileActivity() {
  const { attempts, loading } = useDashboardQuizAttempts(3);
  const { entries, loading: creditsLoading } = useCreditHistory();

  const creditRows = entries.slice(0, 2).map((entry) => ({
    id: entry.id,
    title: entry.headline,
    detail: `${entry.dateLabel} · ${entry.timeLabel}`,
    value: entry.direction === "spent" ? `−${entry.amount}` : `+${entry.amount}`,
    to: "/ggaming/credit-history" as const,
  }));

  const hasAttempts = attempts.length > 0;
  const hasCredits = creditRows.length > 0;

  if (loading && creditsLoading) {
    return (
      <section className="profile-mobile-section" aria-label="Recent activity">
        <div className="profile-mobile-skeleton h-24 rounded-2xl" aria-hidden />
      </section>
    );
  }

  if (!hasAttempts && !hasCredits) return null;

  return (
    <section className="profile-mobile-section" aria-labelledby="profile-mobile-activity-heading">
      <div className="profile-mobile-section-head">
        <h2 id="profile-mobile-activity-heading" className="profile-mobile-section-title">
          Recent activity
        </h2>
        <Link
          to="/quiz-history-and-rewards"
          search={{ tab: "history" }}
          className="profile-mobile-link"
        >
          View all
        </Link>
      </div>
      <ul className="profile-mobile-activity-list">
        {attempts.map((attempt) => (
          <li key={attempt.id}>
            <Link
              to="/quiz-history-and-rewards"
              search={{ tab: "history" }}
              className="profile-mobile-activity-row"
            >
              <span className="profile-mobile-activity-icon" aria-hidden>
                🎮
              </span>
              <span className="min-w-0 flex-1">
                <span className="profile-mobile-activity-title">{attempt.title}</span>
                <span className="profile-mobile-activity-meta">
                  {attempt.mode} · {attempt.score}/{attempt.total}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {creditRows.map((row) => (
          <li key={row.id}>
            <Link to={row.to} className="profile-mobile-activity-row">
              <span className="profile-mobile-activity-icon" aria-hidden>
                ✦
              </span>
              <span className="min-w-0 flex-1">
                <span className="profile-mobile-activity-title">{row.title}</span>
                <span className="profile-mobile-activity-meta">{row.detail}</span>
              </span>
              <span className="profile-mobile-activity-value tabular-nums">{row.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Compact iOS-inspired profile dashboard for viewports below md. */
export function ProfileMobileDashboard() {
  const profile = useProfile();
  const signedIn = useAuthStore(selectIsSignedIn);
  const player = useAccountPlayer();
  const analytics = useExplorerAnalytics();
  const { tier, displayName, loading: planLoading } = useLibrarySubscriptionTier();

  const planName =
    displayName.trim() && displayName.toLowerCase() !== tier ? displayName : libraryTierLabel(tier);

  const credits = signedIn && Number.isFinite(player.credits) ? Math.max(0, player.credits) : null;
  const gamesPlayed = analytics.hero.totalQuizzes > 0 ? analytics.hero.totalQuizzes : null;
  const totalWins = analytics.gameModes.reduce((sum, mode) => sum + mode.wins, 0);
  const wins = totalWins > 0 ? totalWins : null;
  const accuracy =
    gamesPlayed !== null && analytics.hero.accuracy > 0 ? analytics.hero.accuracy : null;

  const stats = [
    credits !== null
      ? { key: "credits", label: "Credits", value: credits, format: (n: number) => String(n) }
      : null,
    gamesPlayed !== null
      ? { key: "games", label: "Games", value: gamesPlayed, format: (n: number) => String(n) }
      : null,
    wins !== null
      ? { key: "wins", label: "Wins", value: wins, format: (n: number) => String(n) }
      : null,
    accuracy !== null && wins === null
      ? {
          key: "accuracy",
          label: "Accuracy",
          value: accuracy,
          format: (n: number) => `${n.toFixed(1)}%`,
        }
      : null,
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: number;
    format: (n: number) => string;
  }[];

  return (
    <div className="profile-mobile-root pb-6">
      <AnimatedSection>
        <header className="profile-mobile-identity">
          <div className="profile-mobile-identity-row">
            <div className="profile-mobile-avatar-wrap">
              {profile.identityPending ? (
                <span
                  className="profile-mobile-skeleton block h-20 w-20 rounded-full"
                  aria-hidden
                />
              ) : (
                <UserAvatar
                  avatarUrl={profile.avatarUrl}
                  avatarId={profile.avatarId}
                  size={80}
                  className="profile-mobile-avatar"
                  alt={profile.displayName ? `${profile.displayName} avatar` : "Profile avatar"}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              {profile.identityPending ? (
                <span
                  className="profile-mobile-skeleton mt-1 block h-6 w-40 rounded-md"
                  aria-hidden
                />
              ) : (
                <h1 className="profile-mobile-name truncate">
                  {profile.displayName || "Profile unavailable"}
                </h1>
              )}
              {profile.handle ? (
                <p className="profile-mobile-handle truncate">{profile.handle}</p>
              ) : null}
              {signedIn && !planLoading ? (
                <span className="profile-mobile-tier">{planName}</span>
              ) : null}
              {profile.identityError ? (
                <button
                  type="button"
                  className="mt-1 text-xs text-[#4a86b8] underline underline-offset-2"
                  onClick={() => profile.retryProfile()}
                >
                  Retry
                </button>
              ) : null}
            </div>
          </div>

          <div className="profile-mobile-toolbar">
            <Link to="/profile/edit" className="profile-mobile-chip-btn">
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
              Edit
            </Link>
            <Link
              to="/settings"
              search={{} as never}
              className="profile-mobile-chip-btn profile-mobile-chip-btn--dark"
            >
              <Settings2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
              Settings
            </Link>
          </div>

          {profile.bio ? <p className="profile-mobile-bio line-clamp-2">{profile.bio}</p> : null}
        </header>
      </AnimatedSection>

      {stats.length > 0 ? (
        <AnimatedSection className="profile-mobile-section">
          <div
            className={cn(
              "profile-mobile-stats",
              stats.length === 2 && "profile-mobile-stats--two",
              stats.length === 1 && "profile-mobile-stats--one",
            )}
            role="list"
          >
            {stats.map((stat) => (
              <div key={stat.key} className="profile-mobile-stat" role="listitem">
                <p className="profile-mobile-stat-value tabular-nums">{stat.format(stat.value)}</p>
                <p className="profile-mobile-stat-label">{stat.label}</p>
              </div>
            ))}
          </div>
        </AnimatedSection>
      ) : null}

      <AnimatedSection className="profile-mobile-section">
        <div className="profile-mobile-actions">
          <Link
            to="/quiz-history-and-rewards"
            search={{ tab: "achievements" }}
            className="profile-mobile-action"
          >
            <Flag className="h-4 w-4 shrink-0 text-[#4a86b8]" strokeWidth={1.75} aria-hidden />
            <span>Flag collection</span>
          </Link>
          <Link to="/ggaming/credit-history" className="profile-mobile-action">
            <Receipt className="h-4 w-4 shrink-0 text-[#4a86b8]" strokeWidth={1.75} aria-hidden />
            <span>Credit history</span>
          </Link>
        </div>
      </AnimatedSection>

      <AnimatedSection className="profile-mobile-section">
        <ProfileGamingCarousel />
      </AnimatedSection>

      <ProfileMobileActivity />

      <p className="profile-mobile-footer-meta px-4 pt-2 text-center text-[0.65rem] text-[#9ca3af]">
        {profile.joinedAt ? `Member since ${formatJoinDate(profile.joinedAt)}` : null}
      </p>
    </div>
  );
}
