/** Popular search chips in the Gstore search modal — existing category routes only. */
import { categoryLabel } from "../data/taxonomy.ts";

export const GSTORE_SEARCH_POPULAR = [
  { label: categoryLabel("tshirts"), slug: "tshirts" },
  { label: "Hoodie", slug: "hoodies" },
  { label: "Accessories", slug: "accessories" },
] as const;