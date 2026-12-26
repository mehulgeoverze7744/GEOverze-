import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Modal, SearchBar } from "@/components/shared";
import { cn } from "@/lib/utils";
import { useStoreStore } from "@/stores/storeStore";

import { geostoreActionLinkClass } from "./geostore-action-link";
import { PRODUCTS } from "../data/products";
import { productImageForSlug } from "../data/productImages";
import { categoryLabel } from "../data/taxonomy";
import { searchStoreProducts } from "../lib/filter";
import { gstoreOrdersShowcaseProducts } from "../lib/gstoreOrdersShowcase";
import { GSTORE_SEARCH_POPULAR } from "../lib/gstoreSearchPopular";

import "../storefront/gstore-wishlist-bookmark.css";
import { GstoreWishlistBookmark } from "../storefront/GstoreWishlistBookmark";
import "./geostore-search.css";

const SEARCH_DEBOUNCE_MS = 280;

/**
 * Fixed Gstore search icon — opens the product search panel.
 * `renderTrigger` lets a surface with its own visual language (the storefront)
 * supply the opener while reusing the same search panel and catalogue search.
 */
export function GeostoreSearchButton({
  className,
  renderTrigger,
}: {
  className?: string;
  renderTrigger?: (props: { open: boolean; onOpen: () => void }) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const rememberSearch = useStoreStore((state) => state.rememberSearch);
  const thumbs = useMemo(() => gstoreOrdersShowcaseProducts(), []);

  const results = useMemo(
    () => searchStoreProducts(PRODUCTS, submittedQuery, 12),
    [submittedQuery],
  );

  const hasSubmitted = submittedQuery.trim().length > 0;

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      const next = query.trim().replace(/\s+/g, " ");
      setSubmittedQuery(next);
      if (next.length >= 2) rememberSearch(next);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [open, query, rememberSearch]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setSubmittedQuery("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = query.trim().replace(/\s+/g, " ");
    setQuery(next);
    setSubmittedQuery(next);
    if (next) rememberSearch(next);
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger({ open, onOpen: () => setOpen(true) })
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Search Gstore"
          title="Search"
          className={cn(geostoreActionLinkClass(open), className)}
        >
          <Search className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </button>
      )}

      <Modal
        open={open}
        onOpenChange={(next) => {
          if (!next) close();
          else setOpen(true);
        }}
        title="Search Gstore"
        className="gvrze-gstore-search gap-0 overflow-hidden"
      >
        <div className="gvrze-gstore-search__body">
          <form onSubmit={handleSubmit}>
            <SearchBar
              id={inputId}
              ref={inputRef}
              label="Search Gstore products"
              placeholder="Search Tshirts, Hoodies..."
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => {
                setQuery("");
                setSubmittedQuery("");
                inputRef.current?.focus();
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  close();
                }
              }}
            />
          </form>

          <p className="sr-only" aria-live="polite">
            {hasSubmitted
              ? `${results.length} products for ${submittedQuery}`
              : "Type a product name to search"}
          </p>

          {hasSubmitted ? (
            results.length > 0 ? (
              <ul className="gvrze-gstore-search__results">
                {results.map((product) => {
                  const image = productImageForSlug(product.slug);
                  return (
                    <li key={product.id}>
                      <Link
                        to="/gstore/product/$slug"
                        params={{ slug: product.slug }}
                        onClick={close}
                        className="gvrze-gstore-search__result"
                      >
                        <span className="gvrze-gstore-search__result-thumb relative">
                          {image ? (
                            <img src={image.src} alt="" width={48} height={60} loading="lazy" />
                          ) : null}
                          {product.group === "rewards" ? null : (
                            <GstoreWishlistBookmark
                              slug={product.slug}
                              productName={product.name}
                              size="compact"
                            />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="gvrze-gstore-search__result-name">{product.name}</span>
                          <span className="gvrze-gstore-search__result-meta">
                            {categoryLabel(product.category)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="gvrze-gstore-search__empty">
                No Gstore matches for “{submittedQuery}”.
              </p>
            )
          ) : (
            <>
              <p className="gvrze-gstore-search__popular-label">Popular Searches</p>
              <div className="gvrze-gstore-search__chips">
                {GSTORE_SEARCH_POPULAR.map((chip) => (
                  <Link
                    key={chip.label}
                    to="/gstore/category/$slug"
                    params={{ slug: chip.slug }}
                    onClick={close}
                    className="gvrze-gstore-search__chip"
                  >
                    {chip.label}
                  </Link>
                ))}
              </div>
              {thumbs.length > 0 ? (
                <ul className="gvrze-gstore-search__thumbs" aria-label="Featured Gstore products">
                  {thumbs.map((item) => (
                    <li key={item.slug} className="relative">
                      <Link
                        to="/gstore/product/$slug"
                        params={{ slug: item.slug }}
                        onClick={close}
                        className="gvrze-gstore-search__thumb-link"
                      >
                        <img
                          src={item.src}
                          alt={item.alt}
                          width={79}
                          height={100}
                          loading="lazy"
                          decoding="async"
                        />
                      </Link>
                      <GstoreWishlistBookmark slug={item.slug} productName={item.alt} size="compact" />
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
