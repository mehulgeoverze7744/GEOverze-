import {
  BRAND_ALTERNATE_NAMES,
  BRAND_LOGO_URL,
  BRAND_OG_IMAGE,
  BRAND_SAME_AS,
  SITE_ORIGIN,
} from "./constants.ts";
import { site } from "../../config/site.ts";

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: `${SITE_ORIGIN}/`,
    logo: BRAND_LOGO_URL,
    sameAs: BRAND_SAME_AS,
  };
}

/** Homepage only — do not duplicate on other routes. */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    alternateName: [...BRAND_ALTERNATE_NAMES],
    url: `${SITE_ORIGIN}/`,
  };
}

export function jsonLdScript(data: Record<string, unknown>) {
  return {
    type: "application/ld+json" as const,
    children: JSON.stringify(data),
  };
}

function sectionAbsoluteUrl(pathname: string): string {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (path === "/") return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${path.replace(/\/+$/, "") || "/"}`;
}

export type BreadcrumbJsonLdItem = {
  name: string;
  pathname: string;
};

export function breadcrumbJsonLd(items: BreadcrumbJsonLdItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: sectionAbsoluteUrl(item.pathname),
    })),
  };
}

export function webPageJsonLd(input: {
  name: string;
  description: string;
  pathname: string;
}) {
  const url = sectionAbsoluteUrl(input.pathname);
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.name,
    description: input.description,
    url,
    isPartOf: {
      "@type": "WebSite",
      name: site.name,
      url: `${SITE_ORIGIN}/`,
    },
  };
}

export type ProductJsonLdInput = {
  name: string;
  url: string;
  description?: string;
  image?: string;
};

/** Minimal Product schema when PDP fields are incomplete — omit offers without price. */
export function productJsonLd(input: ProductJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    url: input.url,
    ...(input.description ? { description: input.description } : {}),
    ...(input.image ? { image: [input.image] } : {}),
    brand: { "@type": "Brand", name: site.name },
  };
}

export type ArticleJsonLdInput = {
  headline: string;
  description: string;
  url: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
};

export function blogPostingJsonLd(input: ArticleJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description,
    url: input.url,
    mainEntityOfPage: input.url,
    ...(input.image ? { image: [input.image] } : {}),
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    author: {
      "@type": "Organization",
      name: input.authorName ?? "GVRZE Studio",
    },
    publisher: {
      "@type": "Organization",
      name: site.name,
      logo: { "@type": "ImageObject", url: BRAND_OG_IMAGE },
    },
  };
}