/**
 * Unified product detail page for the Gstorefront.
 *
 * Matches the clean white / light-grey Figma reference design:
 *   - Vertical thumbnail strip + large main image (left column)
 *   - Product info card with size selector and CTAs (right column)
 *   - Tabbed content: Product Description / Shipping / Washcare
 *   - "You may also like" section with product cards
 *
 * Wraps in #gvrze-storefront so storefront.css hides the global nav
 * and injects the StorefrontNav. The shared site footer stays visible.
 */

import "./storefront.css";

import { useState, useRef, useEffect, useLayoutEffect, useMemo, type MouseEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, Lock, Plus } from "lucide-react";
import { toast } from "sonner";

import { useEntitlements } from "@/hooks/useEntitlements";
import { cn } from "@/lib/utils";
import { useStoreStore } from "@/stores/storeStore";
import { membershipDiscountLabel } from "../lib/membershipDiscount";

import { productDetailShowsWashcareTab, type StoreCategoryId } from "../data/taxonomy";
import { productRequiresTshirtSizeSelection } from "../lib/gstoreTshirtAddToCart";
import { resolveStoreProduct } from "../lib/resolveStoreProduct";
import { useStoreActions } from "../lib/useStoreActions";
import { ComingSoonImageOverlay } from "./ComingSoonImageOverlay";
import { GstoreWishlistBookmark } from "./GstoreWishlistBookmark";
import { SpecialColourBadge } from "./SpecialColourBadge";
import { SizeGuideDialog } from "./SizeGuideDialog";
import { StorefrontNav } from "./StorefrontNav";
import { StorefrontProductImage } from "./StorefrontProductImage";
import {
  APPAREL_SELECTABLE_SIZES,
  TSHIRT_SELECTABLE_SIZES,
  apparelSizesFrom,
  isSelectableTshirtSize,
  tshirtSizesFrom,
} from "./sizeGuide";
import { GvrzeProDiscountBadge } from "./GvrzeProDiscountBadge";
import { StorefrontProductPriceRow } from "./StorefrontProductPriceRow";
import { ProductPaymentSelector } from "./ProductPaymentSelector";
import { SF_SHELL, SF_UI_FONT, StorefrontCardPrice } from "./storefront-ui";
import { useStoreCreditsState } from "../lib/useStoreCredits";
import {
  getProductPrice,
  gstoreTeeCompareAtMinorForSlug,
  resolveGstoreCreditPrice,
} from "../lib/gstoreProductPrices";
import {
  StorefrontLaunchOfferPrice,
  StorefrontProductTitleRow,
} from "./StorefrontLaunchOfferPrice";
import { productSupportsDualPayment, type GstorePaymentMethod } from "../lib/gstoreDualPricing";
import { isLookbookProduct } from "../data/catalogAvailability";
import { isPurchaseLocked, productBySlug } from "../data/products";

// ─── Types ────────────────────────────────────────────────────────────────────

export type SFGalleryImage = {
  src: string;
  alt: string;
};

export type SFColorOption = {
  id: string;
  label: string;
  hex: string;
  /** URL of the product photo for this colour (swatch preview and single-image fallback). */
  image: string;
  /**
   * Full ordered gallery for this colour.
   * When provided, selecting this colour replaces the entire thumbnail strip
   * with this gallery and resets the main image to the first slide.
   * When absent, only `image` is shown for this colour.
   */
  gallery?: SFGalleryImage[];
};

export type SFRelatedProduct = {
  slug: string;
  name: string;
  priceLabel: string;
  image: string;
  imageAlt: string;
  /** Card background colour (for coloured-background product cards). */
  tone?: string;
  comingSoon?: boolean;
  /** Letterbox full sticker sheets without cropping. */
  imageContain?: boolean;
};

export type StorefrontProductPageProps = {
  /** Slug used for wishlist state key AND for the server-side price lookup. */
  slug: string;
  name: string;
  categoryLabel: string;
  priceLabel: string;
  /** Primary gallery images (at least one required). */
  images: SFGalleryImage[];
  /**
   * Colour variants. Swatches render only when `enableColorSelector` is true
   * and this array has more than one entry.
   */
  colors?: SFColorOption[];
  /**
   * Opt-in colour picker. Default is false — Gstore products ship as one
   * colour unless a product is explicitly approved for variants.
   */
  enableColorSelector?: boolean;
  /** Locked default colour label for cart and checkout when there is no picker. */
  defaultColourLabel?: string;
  /** Available size labels. Apparel defaults to S–XXL. */
  sizes?: string[];
  /** Hide the apparel size row (stickers, desk objects). */
  hideSizes?: boolean;
  /** Show a quantity stepper above the cart actions. */
  showQuantity?: boolean;
  description?: string;
  highlights?: string[];
  stylingTip?: string;
  washcare?: string[];
  related?: SFRelatedProduct[];
  /** Category slug used in the breadcrumb. Defaults to "tshirts". */
  categorySlug?: string;
  /** Canonical catalogue category — drives Washcare visibility (hidden for stickers). */
  productCategory?: StoreCategoryId;
  /** PRIME vs BASIC — selects the T-shirt measurement chart in the size guide. */
  tshirtCollectionLine?: "prime" | "basics";
  /** Lookbook preview — blurred gallery, disabled purchase, wishlist still works. */
  comingSoon?: boolean;
  /** Shelf hidden / purchase paused — full PDP, cart and checkout blocked. */
  purchaseLocked?: boolean;
  /** Exclusive colourway badge on the main gallery image. */
  specialColour?: boolean;
  /** Third-tab label. Defaults to Washcare so T-shirt pages stay unchanged. */
  careTabLabel?: string;
  /** PDP gallery fit — sticker sheets use contain on a white square stage. */
  galleryImageFit?: "cover" | "contain";
  galleryAspectClassName?: string;
  gallerySurfaceClassName?: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_SIZES = [...APPAREL_SELECTABLE_SIZES];

/** Ignore tiny taps; require a mostly-horizontal gesture so page scroll still works. */
const GALLERY_SWIPE_PX = 48;
const GALLERY_SWIPE_RATIO = 1.25;

function MemberDiscountHint() {
  const { gstoreDiscountBps, membership } = useEntitlements();
  const label = membershipDiscountLabel(gstoreDiscountBps);
  if (!label || !membership) return null;
  return (
    <p className={`mt-1.5 text-[12px] font-medium text-emerald-700 ${SF_UI_FONT}`}>
      {membership.planName}: {label} at checkout
    </p>
  );
}

const DEFAULT_SHIPPING = `Orders are dispatched within 1–2 business days of payment confirmation. Delivery takes 5–7 business days across India. We currently deliver across India only. International shipping is not available at this time. Tracking details are sent via email once your order is packed.`;

const TSHIRT_SHIPPING = `Orders are dispatched within 1–2 business days of payment confirmation. Delivery takes 7–10 business days across India. We currently deliver across India only. International shipping is not available at this time. Tracking details are sent via email once your order is packed.`;

// ─── Small sub-components ─────────────────────────────────────────────────────

function SizeButton({
  label,
  selected,
  disabled = false,
  compactMobile = false,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  /** T-shirt PDP: equal-width single-row pills below `sm`. */
  compactMobile?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-disabled={disabled || undefined}
      className={cn(
        "sfpp-size-pill flex items-center justify-center font-medium transition-colors duration-150",
        compactMobile
          ? "h-[31px] min-h-[36px] min-w-0 flex-1 basis-0 rounded-full px-1.5 text-[12px] sm:h-[35px] sm:min-h-0 sm:min-w-[88px] sm:flex-none sm:basis-auto sm:rounded-[26px] sm:px-4 sm:text-[13px]"
          : "h-[35px] min-w-[88px] rounded-[26px] px-4 text-[13px]",
        selected
          ? "bg-black text-white"
          : "border border-[#d0d0d0] bg-white text-black hover:border-black",
        disabled &&
          "cursor-not-allowed border-[#e8e8e8] bg-[#f5f5f5] text-[#b0b0b0] hover:border-[#e8e8e8]",
      )}
    >
      {label}
    </button>
  );
}

function QuantityStepper({
  quantity,
  onDecrease,
  onIncrease,
}: {
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div className="sfpp-qty-stepper mt-2 inline-flex max-w-full items-center rounded-full border border-[#d8dee6] bg-white">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={onDecrease}
        className="sfpp-qty-btn flex shrink-0 items-center justify-center leading-none text-[#555] transition-colors hover:text-black"
      >
        −
      </button>
      <span className="sfpp-qty-value text-center font-medium tabular-nums text-black">
        {quantity}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={onIncrease}
        className="sfpp-qty-btn flex shrink-0 items-center justify-center leading-none text-[#555] transition-colors hover:text-black"
      >
        +
      </button>
    </div>
  );
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "sfpp-desc-tab pb-3 text-[12px] tracking-wide transition-colors duration-150",
        active ? "border-b-2 border-black text-black" : "text-[#888888] hover:text-black",
      )}
    >
      {label}
    </button>
  );
}

function ColorSwatch({
  color,
  selected,
  onClick,
}: {
  color: SFColorOption;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={color.label}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "h-7 w-7 rounded-full border-2 transition-all duration-150",
        selected ? "border-black ring-2 ring-black ring-offset-2" : "border-white",
      )}
      style={{ backgroundColor: color.hex }}
    />
  );
}

function RelatedCard({ product }: { product: SFRelatedProduct }) {
  const { addProduct } = useStoreActions();
  const relatedSellingMinor =
    getProductPrice(product.slug)?.priceMinor ?? resolveStoreProduct(product.slug)?.price ?? null;
  const relatedMrpMinor = gstoreTeeCompareAtMinorForSlug(product.slug);
  const productLink = {
    to: "/gstore/product/$slug" as const,
    params: { slug: product.slug },
  };

  function handleQuickAdd(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const resolved = resolveStoreProduct(product.slug);
    if (!resolved || product.comingSoon) return;
    addProduct(resolved);
  }

  return (
    <li className="min-w-0">
      <div
        className={cn(
          "relative overflow-hidden rounded-[11px]",
          product.imageContain ? "aspect-square bg-white" : "aspect-[324/407]",
        )}
        style={product.imageContain ? undefined : { backgroundColor: product.tone ?? "#f0f0f0" }}
      >
        <Link {...productLink} tabIndex={-1} aria-hidden="true" className="absolute inset-0 block">
          <img
            src={product.image}
            alt={product.imageAlt}
            className={cn(
              "absolute inset-0 h-full w-full object-center",
              product.imageContain ? "object-contain p-2" : "object-cover",
              product.comingSoon
                ? "scale-[1.14] blur-[12px]"
                : !product.imageContain && "transition-transform duration-300 hover:scale-105",
            )}
            loading="lazy"
            decoding="async"
          />
          {product.comingSoon ? <ComingSoonImageOverlay /> : null}
        </Link>
        {teeHasSpecialColourBadge(product.slug) ? <SpecialColourBadge /> : null}
        <GstoreWishlistBookmark slug={product.slug} productName={product.name} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="text-[13px] font-normal leading-snug text-black sm:text-[15px]">
            <Link {...productLink} className="transition-opacity hover:opacity-60">
              {product.name}
            </Link>
          </p>
          {relatedSellingMinor !== null ? (
            <div className="sm:mt-1">
              <StorefrontLaunchOfferPrice
                variant="related"
                sellingMinor={relatedSellingMinor}
                mrpMinor={relatedMrpMinor}
              />
            </div>
          ) : (
            <StorefrontCardPrice variant="promo" className="gvrze-card-price--related sm:mt-1">
              {product.priceLabel}
            </StorefrontCardPrice>
          )}
        </div>
        {product.comingSoon ? null : (
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Add ${product.name} to cart`}
            title="Add to cart"
            className="mb-0.5 inline-flex h-[29px] w-[39px] shrink-0 items-center justify-center rounded-[8px] border border-black/10 bg-white text-black transition-colors hover:bg-black hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        )}
      </div>
    </li>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

type Tab = "description" | "shipping" | "washcare";

/**
 * Unified storefront product detail page.
 * Renders its own nav via the #gvrze-storefront wrapper; the shared site
 * footer stays visible so product pages match the homepage.
 */
export function StorefrontProductPage({
  slug,
  name,
  categoryLabel,
  priceLabel,
  images,
  colors,
  enableColorSelector = false,
  defaultColourLabel,
  sizes = DEFAULT_SIZES,
  hideSizes = false,
  showQuantity = false,
  description,
  highlights,
  stylingTip,
  washcare,
  related = [],
  categorySlug = "tshirts",
  productCategory,
  tshirtCollectionLine,
  comingSoon = false,
  purchaseLocked = false,
  specialColour = false,
  careTabLabel = "Washcare",
  galleryImageFit = "cover",
  galleryAspectClassName = "aspect-[562/748] max-lg:aspect-[562/684]",
  gallerySurfaceClassName = "bg-[#f6f6f6]",
}: StorefrontProductPageProps) {
  const colorPickerColors = enableColorSelector && colors && colors.length > 1 ? colors : undefined;
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState<string | null>(
    colorPickerColors?.[0]?.id ?? null,
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<GstorePaymentMethod>("inr");
  const { balance, signedIn, authReady } = useStoreCreditsState();
  const [activeTab, setActiveTab] = useState<Tab>("description");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const leftColRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const gallerySurfaceRef = useRef<HTMLDivElement>(null);
  const gallerySwipeStart = useRef<{ x: number; y: number } | null>(null);
  const gallerySwipeLock = useRef(0);
  const galleryIndexRef = useRef(0);
  const galleryCountRef = useRef(0);
  const setGalleryIndexRef = useRef(setSelectedImageIdx);
  setGalleryIndexRef.current = setSelectedImageIdx;

  const navigate = useNavigate();
  const isSaved = useStoreStore((s) => s.wishlistItems.some((row) => row.slug === slug));
  const wishlistToggleFn = useStoreStore((s) => s.toggleWishlist);
  const { addProduct } = useStoreActions();
  const product = resolveStoreProduct(slug);
  const hybridCreditPrice = product ? resolveGstoreCreditPrice(product.slug) : null;
  const hybridInrMinor = getProductPrice(slug)?.priceMinor ?? product?.price ?? null;
  const launchMrpMinor = gstoreTeeCompareAtMinorForSlug(slug);
  const dualPayment =
    Boolean(product && productSupportsDualPayment(product) && !comingSoon && !purchaseLocked) &&
    hybridCreditPrice !== null &&
    hybridInrMinor !== null &&
    hybridInrMinor > 0;
  const selectableSizes =
    categorySlug === "tshirts" ? tshirtSizesFrom(sizes) : apparelSizesFrom(sizes);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedColorId(colorPickerColors?.[0]?.id ?? null);
    setSelectedSize(null);
    setQuantity(1);
    setPaymentMethod("inr");
    setActiveTab("description");
    setSizeGuideOpen(false);
    // Reset only when the product route changes — not when the colours array
    // is a new identity from the parent on re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // When a colour swatch is selected, switch to that colour's gallery and
  // reset the thumbnail strip to the first slide.
  function handleColorSelect(colorId: string) {
    setSelectedColorId(colorId);
    setSelectedImageIdx(0);
  }

  // Resolve the gallery images for the currently active colour (or the base images prop).
  //
  // Priority:
  //   1. Active colour has a full gallery  → use it
  //   2. Active colour has only a single image → wrap in a one-element array
  //   3. No colours defined               → use the `images` prop directly
  const activeColor =
    colorPickerColors?.find((c) => c.id === selectedColorId) ?? colorPickerColors?.[0];
  const galleryImages: SFGalleryImage[] = (() => {
    if (activeColor?.gallery && activeColor.gallery.length > 0) return activeColor.gallery;
    if (activeColor?.image) {
      return [{ src: activeColor.image, alt: `${name} — ${activeColor.label}` }];
    }
    return images.filter((img) => Boolean(img.src));
  })();

  const mainImage = galleryImages[selectedImageIdx] ??
    galleryImages[0] ??
    images[0] ?? { src: "", alt: name };
  const galleryCount = galleryImages.length;
  galleryIndexRef.current = selectedImageIdx;
  galleryCountRef.current = galleryCount;

  useEffect(() => {
    const activeThumb = thumbsRef.current?.querySelector<HTMLElement>(
      `[data-sfpp-thumb="${selectedImageIdx}"]`,
    );
    activeThumb?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [selectedImageIdx]);

  /** Desktop/tablet: cap the thumb column to the hero image card height for vertical scroll. */
  useLayoutEffect(() => {
    const root = leftColRef.current;
    const hero = gallerySurfaceRef.current;
    if (!root) return;

    const sync = () => {
      if (galleryCount < 2) {
        root.style.removeProperty("--sfpp-hero-h");
        return;
      }
      if (!window.matchMedia("(min-width: 640px)").matches || !hero) {
        root.style.removeProperty("--sfpp-hero-h");
        return;
      }
      const height = Math.round(hero.getBoundingClientRect().height);
      if (height > 0) root.style.setProperty("--sfpp-hero-h", `${height}px`);
    };

    sync();
    if (!hero) return undefined;

    const ro = new ResizeObserver(sync);
    ro.observe(hero);
    const mq = window.matchMedia("(min-width: 640px)");
    const onMq = () => sync();
    mq.addEventListener("change", onMq);
    window.addEventListener("resize", sync);

    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", sync);
      root.style.removeProperty("--sfpp-hero-h");
    };
  }, [galleryCount, mainImage.src, galleryImageFit, galleryAspectClassName, slug]);

  function goToGalleryImage(index: number) {
    const count = galleryCountRef.current;
    if (count < 1) return;
    const next = ((index % count) + count) % count;
    setGalleryIndexRef.current(next);
  }

  useLayoutEffect(() => {
    const node = gallerySurfaceRef.current;
    if (!node) return;

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (touch) beginGallerySwipe(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (touch) finishGallerySwipe(touch.clientX, touch.clientY);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      beginGallerySwipe(event.clientX, event.clientY);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      finishGallerySwipe(event.clientX, event.clientY);
    };
    const onCancel = () => {
      gallerySwipeStart.current = null;
    };

    node.addEventListener("touchstart", onTouchStart, { passive: true });
    node.addEventListener("touchend", onTouchEnd, { passive: true });
    node.addEventListener("touchcancel", onCancel, { passive: true });
    node.addEventListener("pointerdown", onPointerDown, { passive: true });
    node.addEventListener("pointerup", onPointerUp, { passive: true });
    node.addEventListener("pointercancel", onCancel, { passive: true });
    return () => {
      node.removeEventListener("touchstart", onTouchStart);
      node.removeEventListener("touchend", onTouchEnd);
      node.removeEventListener("touchcancel", onCancel);
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("pointerup", onPointerUp);
      node.removeEventListener("pointercancel", onCancel);
    };
  }, []);

  function beginGallerySwipe(x: number, y: number) {
    if (galleryCountRef.current < 2) return;
    gallerySwipeStart.current = { x, y };
  }

  function finishGallerySwipe(x: number, y: number) {
    const origin = gallerySwipeStart.current;
    gallerySwipeStart.current = null;
    const count = galleryCountRef.current;
    if (!origin || count < 2) return;
    const dx = x - origin.x;
    const dy = y - origin.y;
    if (Math.abs(dx) < GALLERY_SWIPE_PX) return;
    if (Math.abs(dx) < Math.abs(dy) * GALLERY_SWIPE_RATIO) return;
    const now = Date.now();
    if (now - gallerySwipeLock.current < 280) return;
    gallerySwipeLock.current = now;
    goToGalleryImage(galleryIndexRef.current + (dx < 0 ? 1 : -1));
  }

  function assertSelectableSize(): boolean {
    if (hideSizes) return true;
    if (!selectedSize) {
      toast.error("Please select a size first.");
      return false;
    }
    if (categorySlug === "tshirts" && !isSelectableTshirtSize(selectedSize)) {
      toast.error("Please choose S, M, L, XL or XXL.");
      return false;
    }
    return true;
  }

  function handleAddToCart() {
    if (comingSoon || purchaseLocked) return;
    if (!product) {
      toast.error("This product isn’t available to add yet.");
      return;
    }
    const options: Record<string, string> = {};
    const colorLabel =
      colorPickerColors?.find((entry) => entry.id === selectedColorId)?.label ?? defaultColourLabel;
    if (colorLabel) options["Colour"] = colorLabel;
    if (!hideSizes && !selectedSize) {
      if (productRequiresTshirtSizeSelection(product)) {
        addProduct(product, options, quantity, dualPayment ? paymentMethod : undefined);
        return;
      }
      toast.error("Please select a size first.");
      return;
    }
    if (!assertSelectableSize()) return;
    if (selectedSize) options["Size"] = selectedSize;
    addProduct(product, options, quantity, dualPayment ? paymentMethod : undefined);
  }

  function handleBuyNow() {
    if (comingSoon || purchaseLocked) return;
    if (!assertSelectableSize()) return;
    // Navigate to checkout in Buy Now mode.
    // The server validates the price by slug — the client only passes identifiers.
    const colorLabel =
      colorPickerColors?.find((c) => c.id === selectedColorId)?.label ?? defaultColourLabel;
    void navigate({
      to: "/gstore/checkout",
      search: {
        buyNow: "1",
        slug,
        qty: String(quantity),
        Size: selectedSize ?? undefined,
        Colour: colorLabel,
        Payment: dualPayment && paymentMethod === "credits" ? "Credits" : undefined,
        Design: undefined,
        CustomDesign: undefined,
        Instructions: undefined,
      },
    });
  }

  const washcareList = washcare ?? [
    "Machine wash cold (30°C / 86°F) with like colours.",
    "Do not bleach.",
    "Tumble dry low or air dry flat.",
    "Iron on low heat. Do not iron directly on the print.",
    "Do not dry clean.",
  ];

  const resolvedProductCategory: StoreCategoryId =
    productCategory ?? (categorySlug as StoreCategoryId);
  const showWashcareTab = productDetailShowsWashcareTab(resolvedProductCategory);

  const infoTabs = useMemo(() => {
    const tabs: { id: Tab; label: string }[] = [
      { id: "description", label: "Product Description" },
      { id: "shipping", label: "Shipping" },
    ];
    if (showWashcareTab) {
      tabs.push({ id: "washcare", label: careTabLabel });
    }
    return tabs;
  }, [careTabLabel, showWashcareTab]);

  useEffect(() => {
    if (!showWashcareTab && activeTab === "washcare") {
      setActiveTab("description");
    }
  }, [activeTab, showWashcareTab]);

  return (
    <div id="gvrze-storefront" className="gvrze-storefront-product">
      <StorefrontNav variant="solid" />

      <main className="min-h-0 bg-white pb-[clamp(48px,6vw,96px)]">
        {/* ── Breadcrumb: own row below the header, never under the nav ───── */}
        <div className={`${SF_SHELL} pb-4 pt-5 md:pb-5 md:pt-6`}>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#888888]">
              <li>
                <Link to="/gstore" className="transition-opacity hover:opacity-60">
                  Store
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  to="/gstore/category/$slug"
                  params={{ slug: categorySlug }}
                  className="capitalize transition-opacity hover:opacity-60"
                >
                  {categoryLabel}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-black">{name}</li>
            </ol>
          </nav>
        </div>

        {/* ── Main product layout ────────────────────────────────────────────── */}
        <div
          className={`${SF_SHELL} sfpp-product-grid grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10`}
        >
          {/* ── Left: Gallery ──────────────────────────────────────────────── */}
          <div
            ref={leftColRef}
            className="sfpp-left-col flex min-w-0 w-full flex-col gap-4 sm:flex-row"
          >
            {/* Vertical thumbnail strip (desktop: col, mobile: row at bottom) */}
            {galleryImages.length > 1 && (
              <div
                ref={thumbsRef}
                className="sfpp-thumbs order-2 flex min-h-0 gap-2 sm:order-1 sm:flex-col sm:gap-2.5"
              >
                {galleryImages.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    data-sfpp-thumb={i}
                    {...(i === selectedImageIdx ? { "aria-current": "true" as const } : {})}
                    onClick={() => goToGalleryImage(i)}
                    aria-label={img.alt}
                    className={cn(
                      "h-16 w-14 shrink-0 overflow-hidden rounded-[11px] border-2 transition-all duration-150 sm:h-[154px] sm:w-[155px]",
                      i === selectedImageIdx
                        ? "border-black"
                        : "border-transparent hover:border-[#ccc]",
                    )}
                  >
                    <StorefrontProductImage
                      src={img.src}
                      alt={img.alt}
                      comingSoon={comingSoon}
                      fit={galleryImageFit}
                      surfaceClassName={gallerySurfaceClassName}
                      className="h-full w-full"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main image */}
            <div className="sfpp-main-image order-1 min-w-0 w-full max-w-full flex-1 sm:order-2">
              <div
                ref={gallerySurfaceRef}
                data-sfpp-gallery-swipe=""
                className={cn(
                  "sfpp-main-image-stage relative w-full max-w-full overflow-hidden rounded-[11px] touch-pan-y",
                  gallerySurfaceClassName,
                  galleryImageFit === "contain" && "sfpp-main-image-stage--contain",
                )}
                onTouchStart={(event) => {
                  const touch = event.changedTouches[0];
                  if (touch) beginGallerySwipe(touch.clientX, touch.clientY);
                }}
                onTouchEnd={(event) => {
                  const touch = event.changedTouches[0];
                  if (touch) finishGallerySwipe(touch.clientX, touch.clientY);
                }}
                onTouchCancel={() => {
                  gallerySwipeStart.current = null;
                }}
                onPointerDown={(event) => {
                  if (event.pointerType !== "touch") return;
                  beginGallerySwipe(event.clientX, event.clientY);
                }}
                onPointerUp={(event) => {
                  if (event.pointerType !== "touch") return;
                  finishGallerySwipe(event.clientX, event.clientY);
                }}
                onPointerCancel={() => {
                  gallerySwipeStart.current = null;
                }}
              >
                <StorefrontProductImage
                  key={`${slug}-${selectedColorId ?? "base"}-${mainImage.src}`}
                  src={mainImage.src}
                  alt={mainImage.alt}
                  priority
                  hoverMagnifier
                  comingSoon={comingSoon}
                  fit={galleryImageFit}
                  surfaceClassName={gallerySurfaceClassName}
                  className={cn(
                    "sfpp-gallery-hero h-auto w-full max-w-full",
                    galleryAspectClassName,
                    galleryImageFit === "contain" && "sfpp-sticker-sheet-image",
                  )}
                />
                {comingSoon ? <ComingSoonImageOverlay /> : null}
                {specialColour ? <SpecialColourBadge /> : null}
              </div>
            </div>
          </div>

          {/* ── Right: Figma Desktop 8 — info card + description card ─────── */}
          <div className="sfpp-right-col flex min-w-0 flex-col gap-4">
            <section className="sfpp-info-card rounded-[11px] bg-[#f6f6f6] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {categorySlug !== "tshirts" ? (
                    <p
                      className={`text-[10px] uppercase tracking-[0.2em] text-[#888] ${SF_UI_FONT}`}
                    >
                      {categoryLabel}
                    </p>
                  ) : null}
                  {categorySlug === "tshirts" ? (
                    <StorefrontProductTitleRow
                      name={name}
                      sellingMinor={hybridInrMinor}
                      mrpMinor={launchMrpMinor}
                    />
                  ) : (
                    <div className="mt-1 flex items-start gap-2">
                      <StorefrontProductTitleRow
                        className="min-w-0 flex-1"
                        name={name}
                        sellingMinor={hybridInrMinor}
                        mrpMinor={launchMrpMinor}
                      />
                      {comingSoon ? null : (
                        <button
                          type="button"
                          onClick={handleAddToCart}
                          aria-label={`Add ${name} to cart`}
                          title="Add to cart"
                          className="mt-0.5 inline-flex h-[29px] w-[39px] shrink-0 items-center justify-center rounded-[8px] border border-black/10 bg-white text-black transition-colors hover:bg-black hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                  onClick={() => wishlistToggleFn(slug)}
                  className="mt-1 shrink-0 transition-opacity hover:opacity-60"
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-5 w-5 text-black" strokeWidth={1.75} />
                  ) : (
                    <Bookmark className="h-5 w-5 text-black" strokeWidth={1.75} />
                  )}
                </button>
              </div>

              {dualPayment && hybridInrMinor !== null && hybridCreditPrice !== null ? (
                <>
                  <div className="mt-3">
                    <StorefrontLaunchOfferPrice
                      variant="pdp"
                      sellingMinor={hybridInrMinor}
                      mrpMinor={launchMrpMinor}
                    />
                  </div>
                  <div className="mt-3 flex min-w-0 max-w-full flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    <GvrzeProDiscountBadge />
                    {categorySlug === "tshirts" ? (
                      <span
                        className={cn(
                          "inline-flex min-w-0 max-w-full shrink items-center gap-1 text-[10px] font-semibold uppercase leading-none tracking-[0.14em] text-[#333] sm:gap-1.5 sm:text-[11px]",
                          SF_UI_FONT,
                        )}
                      >
                        <Lock
                          className="h-3 w-3 shrink-0 stroke-[2] text-[#444] sm:h-3.5 sm:w-3.5"
                          aria-hidden
                        />
                        <span className="whitespace-nowrap">SECURE CHECKOUT</span>
                      </span>
                    ) : null}
                  </div>
                  <ProductPaymentSelector
                    className="mt-2.5"
                    method={paymentMethod}
                    onChange={setPaymentMethod}
                    inrMinor={hybridInrMinor}
                    credits={hybridCreditPrice}
                    balance={balance}
                    signedIn={signedIn}
                    authReady={authReady}
                  />
                </>
              ) : (
                <StorefrontProductPriceRow
                  priceLabel={priceLabel}
                  sellingMinor={hybridInrMinor}
                  mrpMinor={launchMrpMinor}
                  showProBadge={!comingSoon}
                />
              )}
              {!dualPayment ? <MemberDiscountHint /> : null}
              {dualPayment && paymentMethod === "inr" ? <MemberDiscountHint /> : null}
              {comingSoon ? (
                <p
                  className={`mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-black/40 ${SF_UI_FONT}`}
                >
                  Coming soon
                </p>
              ) : null}
              {purchaseLocked && !comingSoon ? (
                <p
                  className={`mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-black/40 ${SF_UI_FONT}`}
                >
                  Temporarily unavailable to purchase
                </p>
              ) : null}

              {colorPickerColors && !comingSoon ? (
                <div className="mt-5">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.15em] text-[#555]">
                    Colour:{" "}
                    <span className="normal-case text-black">
                      {colorPickerColors.find((c) => c.id === selectedColorId)?.label ?? ""}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {colorPickerColors.map((c) => (
                      <ColorSwatch
                        key={c.id}
                        color={c}
                        selected={c.id === selectedColorId}
                        onClick={() => handleColorSelect(c.id)}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {!colorPickerColors && defaultColourLabel && !comingSoon ? (
                <div className="mt-5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[#555]">
                    Colour: <span className="normal-case text-black">{defaultColourLabel}</span>
                  </p>
                </div>
              ) : null}

              {hideSizes || comingSoon ? null : (
                <div className="mt-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[#555]">
                      Size
                    </p>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="inline-flex h-[29px] min-w-[111px] items-center justify-center rounded-[26px] border border-black/15 bg-white px-3 text-[11px] font-medium text-black transition-colors hover:border-black"
                    >
                      Size Guide
                    </button>
                  </div>
                  <div
                    className={cn(
                      "sfpp-size-row mt-2.5 flex w-full min-w-0 max-w-full gap-2",
                      categorySlug === "tshirts" || categorySlug === "hoodies"
                        ? "flex-nowrap gap-1.5 sm:flex-wrap"
                        : "flex-wrap",
                    )}
                  >
                    {selectableSizes.map((s) => (
                      <SizeButton
                        key={s}
                        label={s}
                        selected={selectedSize === s}
                        compactMobile={categorySlug === "tshirts" || categorySlug === "hoodies"}
                        onClick={() => setSelectedSize(s)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {!comingSoon ? (
                <div className="sfpp-qty-block mt-4">
                  <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[#555]">
                    Quantity
                  </p>
                  <QuantityStepper
                    quantity={quantity}
                    onDecrease={() => setQuantity((q) => Math.max(1, q - 1))}
                    onIncrease={() => setQuantity((q) => Math.min(10, q + 1))}
                  />
                </div>
              ) : null}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {comingSoon ? (
                  <button
                    type="button"
                    disabled
                    className="sfpp-cta h-11 w-full cursor-not-allowed rounded-[26px] bg-black/80 text-[13px] font-semibold tracking-wide text-white opacity-70"
                  >
                    COMING SOON
                  </button>
                ) : purchaseLocked ? (
                  <button
                    type="button"
                    disabled
                    className="sfpp-cta h-11 w-full cursor-not-allowed rounded-[26px] bg-black/80 text-[13px] font-semibold tracking-wide text-white opacity-70"
                  >
                    UNAVAILABLE
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="sfpp-cta h-11 min-h-[44px] flex-1 rounded-[26px] border border-black bg-white px-6 text-[13px] font-semibold tracking-wide text-black transition-colors duration-150 hover:bg-[#f0f0f0]"
                    >
                      ADD TO BAG
                    </button>
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="sfpp-cta h-11 min-h-[44px] flex-1 rounded-[26px] bg-black px-6 text-[13px] font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-[#222]"
                    >
                      BUY NOW
                    </button>
                  </>
                )}
              </div>
            </section>

            <section className="sfpp-desc-card rounded-[11px] bg-[#f6f6f6] p-5 sm:p-7">
              <div className="sfpp-desc-tabs flex shrink-0 gap-6 border-b border-[#e0e0e0] pb-0.5">
                {infoTabs.map(({ id, label }) => (
                  <TabButton
                    key={id}
                    label={label}
                    active={activeTab === id}
                    onClick={() => setActiveTab(id)}
                  />
                ))}
              </div>

              <div className="sfpp-desc-body product-info-content mt-5 space-y-5">
                {activeTab === "description" && (
                  <>
                    {description && <p className="whitespace-pre-line">{description}</p>}

                    {highlights && highlights.length > 0 && (
                      <div>
                        <p className="sfpp-desc-subhead mb-2">Product Highlights</p>
                        <ul className="space-y-2.5">
                          {highlights.map((h, i) => (
                            <li key={i} className="flex gap-2.5">
                              <span className="product-info-bullet mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {stylingTip && (
                      <div>
                        <p className="sfpp-desc-subhead mb-1.5">Styling Recommendation</p>
                        <p>{stylingTip}</p>
                      </div>
                    )}
                  </>
                )}

                {activeTab === "shipping" && (
                  <p className="whitespace-pre-line">
                    {categorySlug === "tshirts" ? TSHIRT_SHIPPING : DEFAULT_SHIPPING}
                  </p>
                )}

                {showWashcareTab && activeTab === "washcare" && (
                  <ul className="space-y-2.5">
                    {washcareList.map((item, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="product-info-bullet mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* ── You may also like ──────────────────────────────────────────────── */}
        {related.length > 0 && (
          <section
            aria-labelledby="sfpp-related"
            className={`${SF_SHELL} sfpp-related mt-[clamp(48px,6vw,88px)]`}
          >
            <div className="flex items-center justify-between gap-4">
              <h2
                id="sfpp-related"
                className={`text-[18px] font-semibold text-black md:text-[20px] ${SF_UI_FONT}`}
              >
                You may also like
              </h2>
            </div>

            <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4">
              {related.map((p) => (
                <RelatedCard key={p.slug} product={p} />
              ))}
            </ul>
          </section>
        )}
      </main>

      {hideSizes ? null : (
        <SizeGuideDialog
          open={sizeGuideOpen}
          onOpenChange={setSizeGuideOpen}
          sizes={selectableSizes}
          categorySlug={categorySlug}
          tshirtCollectionLine={
            categorySlug === "tshirts" ? (tshirtCollectionLine ?? "prime") : undefined
          }
        />
      )}
    </div>
  );
}

// ─── Convenience wrapper for storefront signature tees ────────────────────────

import {
  relatedStorefrontTees,
  storefrontTeeCollectionLine,
  teeDefaultGallery,
  teeHasSpecialColourBadge,
  teeShowsColorSelector,
  type StorefrontTeeProduct,
} from "./storefront-product-data";

/** Renders a storefront signature tee on the standard product detail page. */
export function StorefrontTeeProductPage({ tee }: { tee: StorefrontTeeProduct }) {
  const catalog = productBySlug(tee.id);
  const comingSoon = catalog
    ? isLookbookProduct({
        slug: catalog.slug,
        category: catalog.category,
        comingSoon: catalog.comingSoon,
      })
    : false;
  const purchaseLocked =
    !comingSoon &&
    (catalog ? isPurchaseLocked(catalog) : isPurchaseLocked({ slug: tee.id, category: "tshirts" }));
  const related = relatedStorefrontTees(tee.id);
  const showColorSelector = teeShowsColorSelector(tee);

  const sfColors: SFColorOption[] | undefined = showColorSelector
    ? tee.colors?.map((c) => ({
        id: c.id,
        label: c.label,
        hex: c.hex,
        image: c.image.src,
        gallery: c.gallery,
      }))
    : undefined;

  const colorsProp = sfColors ? { colors: sfColors, enableColorSelector: true as const } : {};
  const defaultColourProp = tee.defaultColour
    ? { defaultColourLabel: tee.defaultColour.label }
    : {};

  return (
    <StorefrontProductPage
      slug={tee.id}
      name={tee.name}
      categoryLabel={tee.categoryLabel}
      priceLabel={tee.priceLabel}
      images={teeDefaultGallery(tee)}
      {...colorsProp}
      {...defaultColourProp}
      description={tee.description}
      highlights={tee.highlights}
      stylingTip={tee.stylingTip}
      washcare={tee.washcare}
      related={related.map((r) => ({
        slug: r.id,
        name: r.name,
        priceLabel: r.priceLabel,
        image: r.image.src,
        imageAlt: r.image.alt,
        tone: r.tone,
      }))}
      categorySlug="tshirts"
      productCategory="tshirts"
      tshirtCollectionLine={storefrontTeeCollectionLine(tee.id)}
      sizes={[...TSHIRT_SELECTABLE_SIZES]}
      showQuantity
      comingSoon={comingSoon}
      purchaseLocked={purchaseLocked}
      specialColour={tee.specialColour === true}
    />
  );
}
