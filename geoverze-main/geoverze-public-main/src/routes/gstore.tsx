import { createFileRoute } from "@tanstack/react-router";

import { GeostoreLayout } from "@/features/store/components/GeostoreLayout";
import { SF_FONTS_HREF } from "@/features/store/storefront/storefront-assets";

export const Route = createFileRoute("/gstore")({
  head: () => ({
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: SF_FONTS_HREF },
    ],
  }),
  component: GeostoreLayout,
});
