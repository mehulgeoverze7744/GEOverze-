import { createFileRoute, redirect } from "@tanstack/react-router";

import { rewriteLegacyPlayLocation } from "@/features/play/lib/ggamingPaths";

/** Legacy /play/* — 308 to /ggaming/*, query string preserved. */
export const Route = createFileRoute("/play/$")({
  beforeLoad: ({ location }) => {
    throw redirect({
      href: rewriteLegacyPlayLocation({
        pathname: location.pathname,
        search: location.searchStr,
        hash: location.hash,
      }),
      replace: true,
      statusCode: 308,
    });
  },
});