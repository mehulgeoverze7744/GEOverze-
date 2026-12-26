import { Link } from "@tanstack/react-router";
import { MapPin, Pencil, Settings2, Share2 } from "lucide-react";

import { PageShell } from "@/components/layout/PageShell";
import { AnimatedBadge } from "@/components/shared/AnimatedBadge";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SectionContainer } from "@/components/shared/SectionContainer";
import { UserAvatar } from "@/features/auth/components/UserAvatar";
import { useLibrarySubscriptionTier } from "@/features/library/hooks/useLibrarySubscriptionTier";
import { libraryTierLabel } from "@/features/library/lib/access-tier";
import { formatJoinDate, useProfile } from "@/features/profile/lib/useProfile";
import { selectIsSignedIn, useAuthStore } from "@/stores/authStore";
import { ExplorerAnalytics } from "./ExplorerAnalytics";
import { ProfileBio } from "./ProfileBio";
import { ProfileLockedUpgradeCards } from "./ProfileLockedUpgradeCards";
import { ProfileMobileDashboard } from "./mobile/ProfileMobileDashboard";
import "../styles/profile.css";
import "../styles/profile-desktop.css";

/**
 * Public-facing explorer profile.
 *
 * Identity is real (session + onboarding + profile store); statistics and
 * badges are placeholder data until the quiz engine exists.
 */
export function ProfilePage() {
  const profile = useProfile();
  const signedIn = useAuthStore(selectIsSignedIn);
  const { tier, displayName: planDisplayName, loading: planLoading } = useLibrarySubscriptionTier();
  const membershipLabel =
    planDisplayName.trim() && planDisplayName.toLowerCase() !== tier
      ? planDisplayName
      : libraryTierLabel(tier);

  return (
    <PageShell>
      <div id="gvrze-profile-page" className="min-w-0">
        <div className="md:hidden">
          <ProfileMobileDashboard />
        </div>

        <div className="profile-desktop hidden md:block">
          <SectionContainer className="profile-desktop-canvas min-w-0 pt-[var(--space-section-sm)]">
            <AnimatedSection className="overflow-x-clip">
              <div className="profile-desktop-panel">
                <section className="profile-hero" aria-label="Profile">
                  <div className="profile-hero-toolbar">
                    <Link to="/profile/edit" className="profile-ios-btn">
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Edit profile
                    </Link>
                    <Link to="/settings" search={{} as never} className="profile-ios-btn">
                      <Settings2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Settings
                    </Link>
                  </div>

                  <div className="profile-hero-layout">
                    <div className="profile-hero-identity">
                      <div className="profile-hero-avatar-frame">
                        {profile.identityPending ? (
                          <span
                            className="block h-full w-full animate-pulse rounded-full bg-gray-200 motion-reduce:animate-none"
                            aria-hidden
                          />
                        ) : (
                          <UserAvatar
                            avatarUrl={profile.avatarUrl}
                            avatarId={profile.avatarId}
                            size={112}
                            className="profile-hero-avatar-image"
                            alt={
                              profile.displayName ? `${profile.displayName} avatar` : "Profile avatar"
                            }
                          />
                        )}
                      </div>

                      <div className="profile-hero-info min-w-0">
                        {profile.identityPending ? (
                          <span
                            className="block h-8 w-48 animate-pulse rounded-md bg-gray-200 motion-reduce:animate-none"
                            aria-hidden
                          />
                        ) : (
                          <h1 className="profile-display-name truncate">
                            {profile.displayName || "Profile unavailable"}
                          </h1>
                        )}
                        {profile.handle ? <p className="profile-handle">{profile.handle}</p> : null}
                        {profile.identityError ? (
                          <p className="mt-2 text-xs text-foreground/70">
                            {profile.identityError}{" "}
                            <button
                              type="button"
                              className="text-[#1e3a5f] underline underline-offset-2"
                              onClick={() => profile.retryProfile()}
                            >
                              Retry
                            </button>
                          </p>
                        ) : null}
                        {profile.bio ? <ProfileBio bio={profile.bio} /> : null}
                        <div className="profile-meta profile-hero-meta">
                          {profile.country ? (
                            <span className="inline-flex items-center gap-2">
                              <MapPin
                                className="profile-meta-icon h-3.5 w-3.5"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              {profile.country.name}
                            </span>
                          ) : null}
                          {profile.joinedAt ? (
                            <span>Explorer since {formatJoinDate(profile.joinedAt)}</span>
                          ) : null}
                          {signedIn && !planLoading ? (
                            <span>{membershipLabel} plan</span>
                          ) : null}
                          {profile.skillLevel ? (
                            <span>{profile.skillLevel.label} explorer</span>
                          ) : null}
                          <span className="inline-flex items-center gap-2">
                            <Share2
                              className="h-3.5 w-3.5 text-bronze/90"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            Public profile sharing arrives with the community phase
                          </span>
                        </div>
                        {profile.interests.length > 0 ? (
                          <ul className="profile-interests profile-hero-interests">
                            {profile.interests.map((interest) => (
                              <li key={interest.id}>
                                <AnimatedBadge>{interest.label}</AnimatedBadge>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>

                    <aside className="profile-upgrade-aside" aria-label="Premium features">
                      <ProfileLockedUpgradeCards className="profile-upgrade-viewport--grid" />
                    </aside>
                  </div>
                </section>

                <hr className="profile-desktop-divider" />

                <ExplorerAnalytics className="profile-desktop-analytics" />
              </div>
            </AnimatedSection>
          </SectionContainer>
        </div>
      </div>
    </PageShell>
  );
}