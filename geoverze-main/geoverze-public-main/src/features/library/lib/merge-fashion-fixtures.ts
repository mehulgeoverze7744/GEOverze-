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
function shouldUseFashionFixture(remote: Article | undefined, fixture: Article): boolean {
  if (!remote) return true;
  if (!isFashionCategory(remote.category)) return true;
  if ((remote.blocks?.length ?? 0) === 0) return true;
  return false;
}

export function mergeFashionCatalogueFixtures(remote: readonly Article[]): Article[] {
  const bySlug = new Map(remote.map((article) => [article.slug, article]));
  for (const fixture of FASHION_FIXTURES) {
    const existing = bySlug.get(fixture.slug);
    if (shouldUseFashionFixture(existing, fixture)) {
      bySlug.set(fixture.slug, {
        ...fixture,
        resourceId: existing?.resourceId ?? fixture.resourceId,
        views: existing?.views ?? fixture.views,
        likes: existing?.likes ?? fixture.likes,
        bookmarks: existing?.bookmarks ?? fixture.bookmarks,
        minAccessTier: existing?.minAccessTier ?? fixture.minAccessTier,
      });
    }
  }
  return [...bySlug.values()];
}

export function fashionFixtureBySlug(slug: string): Article | undefined {
  return FASHION_FIXTURES.find((article) => article.slug === slug);
}
