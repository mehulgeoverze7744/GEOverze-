import { articleCardImageSrc } from "@/features/library/data/article-card-images";

import { blogPostingJsonLd, breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

import type { ArticleCatalogueMeta } from "../data/fetchPublishedArticles";

import { site } from "@/config/site";

const SITE_ORIGIN = site.url;

/** Build TanStack Router head config from catalogue-safe article metadata. */
export function buildArticleRouteHead(meta: ArticleCatalogueMeta | null | undefined) {
  if (!meta) {
    return {
      meta: [{ title: "Entry not found — Glibrary | GVRZE" }, { name: "robots", content: "noindex" }],
    };
  }

  const pageTitle = `${meta.title} — Glibrary | GVRZE`;
  const pathname = `/glibrary/article/${meta.slug}`;
  const canonical = `${SITE_ORIGIN}${pathname}`;
  const ogImage = articleCardImageSrc(meta.slug);
  const ogImageAbsolute = ogImage ? `${SITE_ORIGIN}${ogImage}` : undefined;

  const head = buildPageHead({
    title: pageTitle,
    description: meta.dek,
    pathname,
    ogType: "article",
    ogImage: ogImageAbsolute,
    twitterImage: ogImageAbsolute,
    jsonLd: [
      blogPostingJsonLd({
        headline: meta.title,
        description: meta.dek,
        url: canonical,
        image: ogImageAbsolute,
        datePublished: meta.publishedAt ?? undefined,
        dateModified: meta.updatedAt ?? meta.publishedAt ?? undefined,
      }),
      breadcrumbJsonLd([
        { name: "GVRZE", pathname: "/" },
        { name: "Glibrary", pathname: "/glibrary" },
        { name: meta.title, pathname },
      ]),
    ],
  });

  return head;
}