import { buildPageHead } from "./page-head.ts";
import { breadcrumbJsonLd, webPageJsonLd } from "./json-ld.ts";

export const PRIMARY_SECTION_URLS = {
  gaming: "/gaming",
  gstore: "/gstore",
  glibrary: "/glibrary",
  pricing: "/pricing",
  createAccount: "/auth/signup",
} as const;

export const SECTION_SEO = {
  gaming: {
    title: "Gaming | Interactive Experiences by GVRZE",
    description:
      "Explore Gaming by GVRZE. Discover interactive geography experiences, quizzes, challenges and multiplayer gaming.",
    pathname: PRIMARY_SECTION_URLS.gaming,
    pageName: "Gaming",
  },
  gstore: {
    title: "Gstore | Premium Streetwear by GVRZE",
    description:
      "Explore GVRZE Gstore for premium graphic tees, streetwear collections and exclusive apparel.",
    pathname: PRIMARY_SECTION_URLS.gstore,
    pageName: "Gstore",
  },
  glibrary: {
    title: "Glibrary | Articles, Gaming and Digital Culture by GVRZE",
    description:
      "Explore Glibrary, the knowledge centre of GVRZE, featuring articles about gaming, fashion, streetwear and digital culture.",
    pathname: PRIMARY_SECTION_URLS.glibrary,
    pageName: "Glibrary",
  },
  pricing: {
    title: "Pricing | GVRZE Membership Plans",
    description:
      "Explore GVRZE membership plans, features, benefits and access to gaming and digital experiences.",
    pathname: PRIMARY_SECTION_URLS.pricing,
    pageName: "Pricing",
  },
  createAccount: {
    title: "Create Your Account | Join GVRZE",
    description:
      "Create your GVRZE account and discover interactive gaming, digital experiences, community features and more.",
    pathname: PRIMARY_SECTION_URLS.createAccount,
    pageName: "Create Account",
  },
} as const;

export type SectionSeoKey = keyof typeof SECTION_SEO;

function sectionBreadcrumb(pageName: string, pathname: string) {
  return breadcrumbJsonLd([
    { name: "GVRZE", pathname: "/" },
    { name: pageName, pathname },
  ]);
}

/** Shared head payload for primary GVRZE section hubs (sitelink candidates). */
export function buildSectionPageHead(section: SectionSeoKey) {
  const meta = SECTION_SEO[section];
  return buildPageHead({
    title: meta.title,
    description: meta.description,
    pathname: meta.pathname,
    jsonLd: [
      webPageJsonLd({
        name: meta.pageName,
        description: meta.description,
        pathname: meta.pathname,
      }),
      sectionBreadcrumb(meta.pageName, meta.pathname),
    ],
  });
}