import { createFileRoute } from "@tanstack/react-router";

import { redirectGeolibraryToGlibrary } from "./geolibrary-legacy-redirect";

export const Route = createFileRoute("/geolibrary/collections/$slug")({
  beforeLoad: ({ location }) => redirectGeolibraryToGlibrary(location),
});
