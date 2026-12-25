/**
 * Single source of truth for site chrome: brand copy, navigation and footer
 * links. Navigation is data, never JSX — future modules register here.
 */

export const site = {
  name: "GVRZE",
  /** Official slogan — used wherever the brand signs off. */
  slogan: "Know Earth",
  /** Official tagline — the second line of the brand lockup. */
  tagline: "Think Global",
  domain: "gvrze.com",
  url: "https://gvrze.com",
  /**
   * Retired public hosts. Apex/www for gvrze.com is configured in Vercel
   * Domains (gvrze.com = production, www.gvrze.com redirects to gvrze.com).
   * Do not also 301 those hosts in application code or vercel.json — that
   * fights Vercel's domain redirect and loops.
   */
  legacyDomains: ["geoverze.com", "www.geoverze.com"] as const,
  description:
    "GVRZE is a cinematic geography universe — play, learn and collect your way across the planet.",
  /**
   * Homepage Watch Demo destination. Leave empty until the official video is live.
   * Build-time override: VITE_GVRZE_DEMO_VIDEO_URL (YouTube URL only).
   */
  demoVideoUrl: "",
} as const;

import type { LinkProps } from "@tanstack/react-router";

export type NavLink = NonNullable<LinkProps["to"]>;

export type NavItem = {
  label: string;
  to: NavLink;
  comingSoon?: boolean;
};

export const mainNav: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "Ggaming", to: "/ggaming" },
  { label: "Gstore", to: "/gstore" },
  { label: "Community", to: "/community" },
  { label: "GVRZE Library", to: "/geolibrary" },
  { label: "Pricing", to: "/pricing" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Quicklinks",
    items: [
      { label: "Ggaming", to: "/ggaming" },
      { label: "GVRZE Library", to: "/geolibrary" },
      { label: "Gstore", to: "/gstore" },
      { label: "Community", to: "/community" },
      { label: "Pricing", to: "/pricing" },
      { label: "Leaderboard", to: "/leaderboard", comingSoon: true },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About", to: "/about" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Privacy Policy", to: "/privacy-policy" },
      { label: "Shipping Policy", to: "/shipping-policy" },
      { label: "Refund & Replacement Policy", to: "/refund-policy" },
      { label: "Disclaimer", to: "/disclaimer" },
      { label: "Terms of Service", to: "/terms-of-service" },
    ],
  },
];

/** About Us leadership — not shown in the site footer. */
export const companyLeadership = {
  founderName: "Mehul Jitendra Pansare",
  coFounders: ["Sarvadnya Mistry", "Nehal Bohara"] as const,
} as const;

/** Official contact phone — Contact Us page only. */
export const companyPhone = {
  phoneDisplay: "+91 8356910865",
  phoneTel: "+918356910865",
} as const;

export type SocialLinkIcon = "x" | "instagram" | "youtube";

export type SocialLink = {
  label: string;
  icon: SocialLinkIcon;
  href?: string;
  /** Accessible name when the icon is a live external link. */
  ariaLabel?: string;
};

/** Footer social icons — URLs defined here for the shared site footer. */
export const socialLinks: SocialLink[] = [
  {
    label: "X",
    icon: "x",
    href: "https://x.com/THEGVRZE",
    ariaLabel: "Follow GVRZE on X",
  },
  {
    label: "Instagram",
    icon: "instagram",
    href: "https://www.instagram.com/thegvrze?bqrl=MWpqN3NwcXBzNGdidg==",
    ariaLabel: "Follow GVRZE on Instagram",
  },
  {
    label: "YouTube",
    icon: "youtube",
    href: "https://www.youtube.com/@GVRZE",
    ariaLabel: "Subscribe to GVRZE on YouTube",
  },
];
