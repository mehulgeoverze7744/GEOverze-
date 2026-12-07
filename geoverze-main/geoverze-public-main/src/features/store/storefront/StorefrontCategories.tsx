import { StorefrontCategoryCards } from "./StorefrontCategoryCards";
import { SF_SHELL, StorefrontSectionHeader } from "./storefront-ui";

/** Shop by category — the three Figma category cards, wired to the existing category shelves. */
export function StorefrontCategories() {
  return (
    <section
      id="collections"
      aria-labelledby="sf-categories"
      className="bg-white py-[clamp(40px,6vw,88px)]"
    >
      <div className={SF_SHELL}>
        <StorefrontSectionHeader headingId="sf-categories" title="Shop By Category" />

        <StorefrontCategoryCards className="mt-[clamp(12px,1.75vw,22px)]" />
      </div>
    </section>
  );
}
