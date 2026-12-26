import { createFileRoute } from "@tanstack/react-router";

import { CategoryScreen } from "@/features/store/components/CatalogueScreens";
import { buildGstoreCategoryHead } from "@/features/store/lib/gstoreCategorySeo";

export const Route = createFileRoute("/gstore/category/$slug")({
  head: ({ params }) => buildGstoreCategoryHead(params.slug),
  component: CategoryScreen,
});
