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
    "GVRZE is an independent gaming and streetwear brand — interactive geography gaming, premium streetwear and digital community at gvrze.com.",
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
  { label: "Gaming", to: "/gaming" },
  { label: "Gstore", to: "/gstore" },
  { label: "Glibrary", to: "/glibrary" },
  { label: "Pricing", to: "/pricing" },
  { label: "Community", to: "/community" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Quicklinks",
    items: [
      { label: "Gaming", to: "/gaming" },
      { label: "Gstore", to: "/gstore" },
      { label: "Glibrary", to: "/glibrary" },
      { label: "Pricing", to: "/pricing" },
      { label: "Create Account", to: "/auth/signup" },
      { label: "Community", to: "/community" },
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
  /** Native tooltip on the circular social button. */
  title?: string;
};

/** Footer social icons — single source for site footer and Organization sameAs SEO. */
export const socialLinks: SocialLink[] = [
  {
    label: "X",
    icon: "x",
    href: "https://x.com/THEGVRZE",
    ariaLabel: "Visit GVRZE on X",
    title: "Visit GVRZE on X",
  },
  {
    label: "Instagram",
    icon: "instagram",
    href: "https://www.instagram.com/thegvrze/",
    ariaLabel: "Visit GVRZE on Instagram",
    title: "Visit GVRZE on Instagram",
  },
  {
    label: "YouTube",
    icon: "youtube",
    href: "https://www.youtube.com/@GVRZE",
    ariaLabel: "Visit GVRZE on YouTube",
    title: "Visit GVRZE on YouTube",
  },
];
