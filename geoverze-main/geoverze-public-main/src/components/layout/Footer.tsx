import { memo } from "react";
import { Link } from "@tanstack/react-router";
import { Instagram, Linkedin, Youtube } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { GvrzeWordmark } from "@/components/shared/GvrzeWordmark";
import { SectionContainer } from "@/components/shared/SectionContainer";
import { footerNav, site, socialLinks, type SocialLink } from "@/config/site";
import { isLeaderboardAvailable, isLeaderboardPath } from "@/features/leaderboard";

import "./footer.css";

const linkClass =
  "transition-colors motion-fast hover:text-bronze focus-visible:outline-none focus-visible:text-bronze";

const socialButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-bronze/25 bg-bronze/5 text-bronze/90 transition-colors motion-fast hover:border-bronze/40 hover:bg-bronze/10 hover:text-bronze focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze/50";

const lucideSocialIcons: Record<Exclude<SocialLink["icon"], "x">, LucideIcon> = {
  instagram: Instagram,
  youtube: Youtube,
  linkedin: Linkedin,
};

function SocialPlatformIcon({ icon, className }: { icon: SocialLink["icon"]; className: string }) {
  if (icon === "x") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  const Icon = lucideSocialIcons[icon];
  return Icon ? <Icon className={className} strokeWidth={1.4} aria-hidden /> : null;
}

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

            <div className="mt-8 flex flex-wrap gap-3">
              {socialLinks.map((social) => {
                const iconClass = "h-4 w-4 shrink-0";
                if (social.href) {
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={social.ariaLabel ?? social.label}
                      aria-label={social.ariaLabel ?? social.label}
                      className={socialButtonClass}
                    >
                      <SocialPlatformIcon icon={social.icon} className={iconClass} />
                    </a>
                  );
                }
                return (
                  <span
                    key={social.label}
                    title={`${social.label} — coming soon`}
                    aria-label={`${social.label} — coming soon`}
                    className="inline-flex h-9 w-9 cursor-default items-center justify-center rounded-full border border-bronze/25 bg-bronze/5 text-bronze/90"
                  >
                    <SocialPlatformIcon icon={social.icon} className={iconClass} />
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
