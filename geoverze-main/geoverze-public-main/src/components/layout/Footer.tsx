import { memo } from "react";
import { Link } from "@tanstack/react-router";
import { Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { GvrzeWordmark } from "@/components/shared/GvrzeWordmark";
import { SectionContainer } from "@/components/shared/SectionContainer";
import { footerNav, site, socialLinks } from "@/config/site";
import { isLeaderboardAvailable, isLeaderboardPath } from "@/features/leaderboard";

import "./footer.css";

const linkClass =
  "transition-colors motion-fast hover:text-bronze focus-visible:outline-none focus-visible:text-bronze";

const socialIcons: Record<string, LucideIcon> = {
  x: Twitter,
  instagram: Instagram,
  youtube: Youtube,
  linkedin: Linkedin,
};

export const Footer = memo(function Footer() {
  return (
    <footer className="relative mt-auto border-t border-bronze/12 bg-background pt-16 pb-10">
      <SectionContainer size="wide">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2.4fr)] lg:items-start">
          <div className="flex flex-col">
            <Link
              to="/"
              aria-label={`${site.name} home`}
              className="inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/50"
            >
              <GvrzeWordmark decorative className="gvrze-footer-wordmark" />
            </Link>
            <p className="mt-6 flex flex-wrap items-center gap-3 text-[0.62rem] uppercase tracking-[0.3em] text-bronze/90">
              <span>{site.slogan}</span>
              <span className="text-bronze/90">/</span>
              <span>{site.tagline}</span>
            </p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-foreground/50">
              Building the world&rsquo;s most engaging geography learning community — exploration,
              education and connection inside one cinematic universe.
            </p>

            <div className="mt-8 flex gap-3">
              {socialLinks.map((social) => {
                const Icon = socialIcons[social.icon];
                return (
                  <span
                    key={social.label}
                    title={`${social.label} — coming soon`}
                    aria-label={`${social.label} — coming soon`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-bronze/25 bg-bronze/5 text-bronze/90"
                  >
                    {Icon ? <Icon className="h-4 w-4" strokeWidth={1.4} aria-hidden /> : null}
                  </span>
                );
              })}
            </div>
          </div>

          <nav aria-label="Footer" className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-12">
            {footerNav.map((group) => (
              <div key={group.title}>
                <p className="text-[0.62rem] uppercase tracking-[0.3em] text-bronze/90">
                  {group.title}
                </p>
                <ul className="mt-5 space-y-3">
                  {group.items.map((item) => (
                    <li key={item.to}>
                      {item.comingSoon ||
                      (!isLeaderboardAvailable() && isLeaderboardPath(item.to)) ? (
                        <span
                          aria-disabled="true"
                          className="inline-flex items-center gap-1.5 text-sm text-foreground/35"
                        >
                          {item.label}
                          <span className="text-[0.58rem] uppercase tracking-[0.16em] text-bronze/70">
                            Soon
                          </span>
                        </span>
                      ) : (
                        <Link to={item.to} className={`text-sm text-foreground/50 ${linkClass}`}>
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <p className="mt-12 text-[0.65rem] uppercase tracking-[0.26em] text-foreground/50">
          &copy; {new Date().getFullYear()} {site.name}. {site.slogan}. {site.tagline}.
        </p>
      </SectionContainer>
    </footer>
  );
});
