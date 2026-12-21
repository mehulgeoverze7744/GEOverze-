import { ARTICLES, type Article } from "@/features/library/data/articles";
import { isFashionCategory } from "@/features/library/data/taxonomy";

export const FASHION_ARTICLE_SLUGS = [
  "big-fits-main-character-energy",
  "outside-the-box-gorpcore",
  "fashion-meets-gaming",
  "rise-of-indian-streetwear",
] as const;

const FASHION_FIXTURES = ARTICLES.filter((article) => isFashionCategory(article.category));

/**
 * Keep Fashion articles visible before the additive SQL migration is applied.
 * Live catalogue rows win on slug so engagement counts stay authoritative.
 */
export function mergeFashionCatalogueFixtures(remote: readonly Article[]): Article[] {
  const bySlug = new Map(remote.map((article) => [article.slug, article]));
  for (const fixture of FASHION_FIXTURES) {
    if (!bySlug.has(fixture.slug)) bySlug.set(fixture.slug, fixture);
  }
  return [...bySlug.values()];
}

export function fashionFixtureBySlug(slug: string): Article | undefined {
  return FASHION_FIXTURES.find((article) => article.slug === slug);
}
