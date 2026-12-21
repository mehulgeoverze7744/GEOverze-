import { site } from "@/config/site";

import { articleCardImageSrc } from "@/features/library/data/article-card-images";

import type { ArticleCatalogueMeta } from "../data/fetchPublishedArticles";

const SITE_ORIGIN = site.url;

/** Build TanStack Router head config from catalogue-safe article metadata. */
export function buildArticleRouteHead(meta: ArticleCatalogueMeta | null | undefined) {
  if (!meta) {
    return {
      meta: [{ title: "Entry not found — GVRZE Library" }, { name: "robots", content: "noindex" }],
    };
  }

  const pageTitle = `${meta.title} — GVRZE Library`;
  const canonical = `${SITE_ORIGIN}/geolibrary/article/${meta.slug}`;
  const ogImage = articleCardImageSrc(meta.slug);
  const ogImageAbsolute = ogImage ? `${SITE_ORIGIN}${ogImage}` : undefined;

  return {
    meta: [
      { title: pageTitle },
      { name: "description", content: meta.dek },
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: meta.dek },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: canonical },
      ...(ogImageAbsolute
        ? [
            { property: "og:image", content: ogImageAbsolute },
            { name: "twitter:image", content: ogImageAbsolute },
          ]
        : []),
    ],
    links: [{ rel: "canonical", href: canonical }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: meta.title,
          description: meta.dek,
          url: canonical,
          image: ogImageAbsolute ? [ogImageAbsolute] : undefined,
          author: { "@type": "Organization", name: "GVRZE Studio" },
          publisher: { "@type": "Organization", name: "GVRZE" },
          mainEntityOfPage: canonical,
        }),
      },
    ],
  };
}
