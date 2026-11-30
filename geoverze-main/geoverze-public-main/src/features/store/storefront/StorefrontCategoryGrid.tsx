import { gridLastRowStartColumn } from "./storefrontGridLayout";
import { EditorialCard, type EditorialItem } from "./EditorialCard";

/**
 * Uniform product-card grid used by every Gstore category and browse page.
 * Equal columns and matching card heights — no featured / masonry tiles.
 *
 *   mobile  < 768px   2 columns
 *   tablet  ≥ 768px   3 columns
 *   desktop ≥ 1280px  4 columns
 */
export function StorefrontCategoryGrid({
  items,
  onAdd,
  columns,
}: {
  items: EditorialItem[];
  onAdd: (item: EditorialItem) => void;
  /** When set, incomplete last rows are centered on the grid. */
  columns?: number;
}) {
  const lastRowStart =
    columns !== undefined ? gridLastRowStartColumn(columns, items.length) : null;
  const firstIncompleteIndex =
    lastRowStart !== null ? items.length - (items.length % columns!) : -1;

  return (
    <div className="gvrze-category-grid">
      {items.map((item, index) => {
        const gridColumnStart =
          lastRowStart !== null && index === firstIncompleteIndex
            ? lastRowStart
            : undefined;
        return (
          <div
            key={item.id}
            className="gvrze-category-grid__cell min-h-0"
            style={gridColumnStart !== undefined ? { gridColumnStart } : undefined}
          >
            <EditorialCard
              item={item}
              {...(item.comingSoon ? {} : { onAdd: () => onAdd(item) })}
            />
          </div>
        );
      })}
    </div>
  );
}
