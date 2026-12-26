import { site, socialLinks } from "../../config/site.ts";

/** Canonical site origin (no trailing slash). */
export const SITE_ORIGIN = site.url;

/** Default Open Graph / X sharing image (square brand mark). */
export const BRAND_OG_IMAGE = `${SITE_ORIGIN}/android-chrome-512x512.png`;

/** Organization logo for JSON-LD (full URL). */
export const BRAND_LOGO_URL = `${SITE_ORIGIN}/assets/gvrze-storefront/gvrze-logo.png`;

export const BRAND_ALTERNATE_NAMES = ["GVRZE Official", "gvrze.com"] as const;

/** Verified official profiles only — from site footer config. */
export const BRAND_SAME_AS = socialLinks
  .map((link) => link.href)
  .filter((href): href is string => Boolean(href));

export const HOME_TITLE = 'GVRZE (pronounce "G-verze") - GVRZE';

export const HOME_DESCRIPTION =
  "GVRZE is an independent gaming and streetwear brand bringing together interactive gaming experiences, premium streetwear, digital culture and a creative community. Discover GVRZE at gvrze.com.";

export const HOME_OG_DESCRIPTION =
  "GVRZE — Gaming, streetwear and digital experiences. Discover the world of GVRZE.";

export const HOME_TWITTER_DESCRIPTION =
  "Gaming, streetwear and digital experiences by GVRZE.";