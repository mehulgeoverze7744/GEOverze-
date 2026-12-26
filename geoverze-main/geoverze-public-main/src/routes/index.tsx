import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/features/marketing";
import {
  BRAND_OG_IMAGE,
  HOME_DESCRIPTION,
  HOME_OG_DESCRIPTION,
  HOME_TITLE,
  HOME_TWITTER_DESCRIPTION,
  buildPageHead,
  websiteJsonLd,
} from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    buildPageHead({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      pathname: "/",
      ogTitle: HOME_TITLE,
      ogDescription: HOME_OG_DESCRIPTION,
      twitterTitle: HOME_TITLE,
      twitterDescription: HOME_TWITTER_DESCRIPTION,
      ogImage: BRAND_OG_IMAGE,
      twitterImage: BRAND_OG_IMAGE,
      jsonLd: websiteJsonLd(),
    }),
  component: HomePage,
});