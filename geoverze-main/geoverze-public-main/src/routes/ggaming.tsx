import { createFileRoute, redirect } from "@tanstack/react-router";

import { rewriteLegacyGgamingLocation } from "@/features/play/lib/gamingPaths";

/** Legacy /ggaming index — 308 to /gaming, query string preserved. */
export const Route = createFileRoute("/ggaming")({
  beforeLoad: ({ location }) => {
    throw redirect({
      href: rewriteLegacyGgamingLocation({
        pathname: location.pathname,
        search: location.searchStr,
        hash: location.hash,
      }),
      replace: true,
      statusCode: 308,
    });
  },
});
