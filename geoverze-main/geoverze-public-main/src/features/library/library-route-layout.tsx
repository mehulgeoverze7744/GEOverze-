import { Outlet } from "@tanstack/react-router";

import { LibraryGeoPageBackground } from "@/features/library/components/LibraryGeoPageBackground";
import "@/features/library/styles/library-chrome.css";
import "@/features/library/styles/library-geo-page-bg.css";

/**
 * Glibrary layout — shared by /glibrary* routes.
 * Legacy /geolibrary* URLs redirect here.
 */
export function GlibraryRouteLayout() {
  return (
    <div id="gvrze-library-page">
      <LibraryGeoPageBackground />
      <Outlet />
    </div>
  );
}