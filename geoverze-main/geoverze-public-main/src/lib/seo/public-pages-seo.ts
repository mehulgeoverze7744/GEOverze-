import { buildPageHead } from "./page-head.ts";
import { breadcrumbJsonLd, webPageJsonLd } from "./json-ld.ts";

export const PUBLIC_PAGES_SEO = {
  about: {
    title: "About GVRZE | Gaming, Streetwear and Digital Culture",
    description:
      "Learn about GVRZE — an independent brand connecting interactive geography gaming, premium Gstore streetwear, Glibrary stories and a growing explorer community.",
    pathname: "/about",
    pageName: "About",
  },
  contact: {
    title: "Contact GVRZE | Support, Press and Partnerships",
    description:
      "Contact GVRZE for customer support, press enquiries, partnerships and general questions about Gaming, Gstore and membership.",
    pathname: "/contact",
    pageName: "Contact",
  },
  community: {
    title: "Community | Connect with GVRZE Explorers",
    description:
      "Join the GVRZE community to share geography discoveries, celebrate streaks, follow topics and connect with players worldwide.",
    pathname: "/community",
    pageName: "Community",
  },
  pricingCompare: {
    title: "Compare GVRZE Membership Plans | Basic, Pro and Explorer",
    description:
      "Compare GVRZE membership plans side by side — gaming allowances, Glibrary access, Gstore perks, rewards and Creator Studio features.",
    pathname: "/pricing/compare",
    pageName: "Compare plans",
  },
} as const;

export type PublicPageSeoKey = keyof typeof PUBLIC_PAGES_SEO;

export function buildPublicPageHead(page: PublicPageSeoKey) {
  const meta = PUBLIC_PAGES_SEO[page];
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
      breadcrumbJsonLd([
        { name: "GVRZE", pathname: "/" },
        { name: meta.pageName, pathname: meta.pathname },
      ]),
    ],
  });
}