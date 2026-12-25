import { createFileRoute } from "@tanstack/react-router";

import { redirectGeolibraryToGlibrary } from "./geolibrary-legacy-redirect";

export const Route = createFileRoute("/geolibrary/creators/$handle")({
  beforeLoad: ({ location }) => redirectGeolibraryToGlibrary(location),
});
