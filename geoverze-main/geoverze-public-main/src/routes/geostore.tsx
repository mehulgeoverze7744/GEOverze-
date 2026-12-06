import { createFileRoute, redirect } from "@tanstack/react-router";

import { rewriteLegacyGeostoreLocation } from "@/features/store/lib/gstoreStorefrontPath";

/** Legacy /geostore index — 308 to /gstore, query string preserved. */
export const Route = createFileRoute("/geostore")({
  beforeLoad: ({ location }) => {
    throw redirect({
      href: rewriteLegacyGeostoreLocation({
        pathname: location.pathname,
        search: location.searchStr,
        hash: location.hash,
      }),
      replace: true,
      statusCode: 308,
    });
  },
});
