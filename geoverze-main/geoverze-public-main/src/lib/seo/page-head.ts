import { BRAND_OG_IMAGE, SITE_ORIGIN } from "./constants.ts";

export type PageHeadInput = {
  title: string;
  description: string;
  /** Pathname including leading slash, e.g. `/pricing`. */
  pathname: string;
  ogTitle?: string;
  ogDescription?: string;
  ogType?: "website" | "article";
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  robots?: "index, follow" | "noindex" | "noindex, nofollow";
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

function absoluteUrl(pathname: string): string {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (path === "/") return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${path.replace(/\/+$/, "") || "/"}`;
}

/** TanStack Router `head` payload with canonical OG/Twitter tags (no duplicates). */
export function buildPageHead(input: PageHeadInput) {
  const canonical = absoluteUrl(input.pathname);
  const ogTitle = input.ogTitle ?? input.title;
  const ogDescription = input.ogDescription ?? input.description;
  const twitterTitle = input.twitterTitle ?? ogTitle;
  const twitterDescription = input.twitterDescription ?? ogDescription;
  const ogImage = input.ogImage ?? BRAND_OG_IMAGE;
  const twitterImage = input.twitterImage ?? ogImage;
  const robots = input.robots ?? "index, follow";

  const meta = [
    { title: input.title },
    { name: "description", content: input.description },
    { name: "robots", content: robots },
    { property: "og:site_name", content: "GVRZE" },
    { property: "og:title", content: ogTitle },
    { property: "og:description", content: ogDescription },
    { property: "og:url", content: canonical },
    { property: "og:type", content: input.ogType ?? "website" },
    { property: "og:image", content: ogImage },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: twitterTitle },
    { name: "twitter:description", content: twitterDescription },
    { name: "twitter:image", content: twitterImage },
  ];

  const links = [{ rel: "canonical" as const, href: canonical }];

  const scripts =
    input.jsonLd === undefined
      ? []
      : (Array.isArray(input.jsonLd) ? input.jsonLd : [input.jsonLd]).map((data) => ({
          type: "application/ld+json" as const,
          children: JSON.stringify(data),
        }));

  return { meta, links, ...(scripts.length > 0 ? { scripts } : {}) };
}