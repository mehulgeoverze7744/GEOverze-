import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import {
  gstoreOrdersShowcaseProducts,
  repeatShowcaseSequence,
} from "../lib/gstoreOrdersShowcase";
import { GstoreWishlistBookmark } from "../storefront/GstoreWishlistBookmark";
import "../storefront/gstore-wishlist-bookmark.css";

const MIN_SEQUENCE_LENGTH = 8;

/** Seamless left-to-right catalogue marquee for the My Orders page. */
export function GstoreOrdersProductShowcase() {
  const sequence = useMemo(() => {
    const items = gstoreOrdersShowcaseProducts();
    return repeatShowcaseSequence(items, MIN_SEQUENCE_LENGTH);
  }, []);

  if (sequence.length === 0) return null;

  return (
    <section className="gstore-orders-showcase" aria-label="Gstore collection">
      <div className="gstore-orders-showcase-viewport">
        <div className="gstore-orders-showcase-track">
          <ShowcaseSequence items={sequence} />
          <ShowcaseSequence items={sequence} ariaHidden />
        </div>
      </div>
    </section>
  );
}

function ShowcaseSequence({
  items,
  ariaHidden = false,
}: {
  items: ReturnType<typeof gstoreOrdersShowcaseProducts>;
  ariaHidden?: boolean;
}) {
  return (
    <ul className="gstore-orders-showcase-seq" aria-hidden={ariaHidden || undefined}>
      {items.map((item, index) => (
        <li key={`${item.slug}-${index}`} className="gstore-orders-showcase-item relative">
          <Link
            to="/gstore/product/$slug"
            params={{ slug: item.slug }}
            className="gstore-orders-showcase-link"
            tabIndex={ariaHidden ? -1 : undefined}
          >
            <img
              src={item.src}
              alt={ariaHidden ? "" : item.alt}
              width={170}
              height={214}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </Link>
          {ariaHidden ? null : (
            <GstoreWishlistBookmark slug={item.slug} productName={item.alt} size="compact" />
          )}
        </li>
      ))}
    </ul>
  );
}
