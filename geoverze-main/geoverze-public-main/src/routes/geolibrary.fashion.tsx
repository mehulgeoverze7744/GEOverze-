import { createFileRoute } from "@tanstack/react-router";

import { redirectGeolibraryToGlibrary } from "./geolibrary-legacy-redirect";

export const Route = createFileRoute("/geolibrary/fashion")({
  beforeLoad: ({ location }) => redirectGeolibraryToGlibrary(location),
});
