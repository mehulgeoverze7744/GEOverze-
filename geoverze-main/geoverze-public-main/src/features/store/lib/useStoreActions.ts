/** Shared shopper actions: add to cart, wishlist. Credit rewards use useCreditPurchase. */
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { useCartStore } from "@/stores/cartStore";
import { useGstoreAddToCartUi } from "@/stores/gstoreAddToCartUi";
import { useStoreStore } from "@/stores/storeStore";

import { isPurchaseLocked, type Product } from "../data/products";
import { productImageForSlug } from "../data/productImages";
import { cartLineIdForProduct, defaultOptions, toCartLine } from "./cart";
import { money } from "./format";
import {
  optionsWithoutTshirtSize,
  optionsWithoutTshirtSizeFrom,
  productRequiresTshirtSizeSelection,
  shouldOpenTshirtSizeModal,
} from "./gstoreTshirtAddToCart";
import {
  GSTORE_PAYMENT_CREDITS,
  gstorePaymentMethodFromOptions,
  productSupportsDualPayment,
  toGstoreDualPaymentCartLine,
  type GstorePaymentMethod,
} from "./gstoreDualPricing";
import { resolveStoreProduct } from "./resolveStoreProduct";
import { isProductionRewardSlug } from "./rewards";
import { isSlugInWishlist, wishlistItemMissingOptions } from "./wishlist";

export function useStoreActions() {
  const add = useCartStore((s) => s.add);
  const remove = useCartStore((s) => s.remove);
  const toggleWishlist = useStoreStore((s) => s.toggleWishlist);
  const addWishlistFromCartLine = useStoreStore((s) => s.addWishlistFromCartLine);
  const removeWishlistItem = useStoreStore((s) => s.removeWishlistItem);
  const wishlistItems = useStoreStore((s) => s.wishlistItems);
  const navigate = useNavigate();

  const addProduct = (
    product: Product,
    options?: Record<string, string>,
    quantity = 1,
    hybridPayment?: GstorePaymentMethod,
    extras?: { feedback?: "toast" | "popup" },
  ): boolean => {
    if (isPurchaseLocked(product)) {
      toast.message("Coming soon", {
        description: `${product.name} isn’t available to purchase yet.`,
      });
      return false;
    }

    if (product.stock === "sold-out") {
      toast.error(`${product.name} is sold out`, { description: "We restock most items weekly." });
      return false;
    }

    if (product.price === null && isProductionRewardSlug(product.slug)) {
      toast.message("Claim from the product page", {
        description: "Credit rewards are claimed instantly — not through the demo checkout.",
        action: {
          label: "View item",
          onClick: () =>
            void navigate({ to: "/gstore/product/$slug", params: { slug: product.slug } }),
        },
      });
      return false;
    }

    if (shouldOpenTshirtSizeModal(product, options)) {
      useGstoreAddToCartUi.getState().openSizeModal({
        slug: product.slug,
        quantity,
        extraOptions: {
          ...optionsWithoutTshirtSize(product),
          ...optionsWithoutTshirtSizeFrom(options),
        },
        ...(hybridPayment ? { hybridPayment } : {}),
      });
      return false;
    }

    const resolvedOptions = options ?? defaultOptions(product);

    const line = productSupportsDualPayment(product)
      ? toGstoreDualPaymentCartLine(product, resolvedOptions, quantity, hybridPayment ?? "inr")
      : toCartLine(product, resolvedOptions, quantity);

    add(line);

    const showPopup =
      extras?.feedback === "popup" ||
      (extras?.feedback !== "toast" && productRequiresTshirtSizeSelection(product));

    if (showPopup) {
      const image = productImageForSlug(product.slug)?.src ?? "";
      const priceLabel =
        line.unitAmount === null ? `${line.unitCredits ?? 0} credits` : money(line.unitAmount);
      const added = useCartStore.getState().lines.find((row) => row.id === line.id);
      useGstoreAddToCartUi.getState().showAddedNotice({
        slug: product.slug,
        name: product.name,
        image,
        size: resolvedOptions["Size"] ?? "",
        quantity: added?.quantity ?? quantity,
        priceLabel,
      });
      return true;
    }

    const paymentNote =
      line.unitAmount === null
        ? "Ready to checkout with credits."
        : hybridPayment === "credits"
          ? "Ready to checkout with credits."
          : product.price === null
            ? "Ready to claim with credits."
            : "Waiting in your cart.";
    toast.success(`${product.name} added`, {
      id: "gstore-add-to-bag",
      duration: 3000,
      description: paymentNote,
      action: {
        label: "View cart",
        onClick: () => {
          const path = typeof window !== "undefined" ? window.location.pathname : "";
          if (path.startsWith("/gstore") && !path.startsWith("/gstore/checkout")) {
            useCartStore.getState().setCartDrawerOpen(true);
          } else {
            void navigate({ to: "/gstore/cart" });
          }
        },
      },
    });
    return true;
  };

  const removeProduct = (product: Product, options?: Record<string, string>) => {
    const id = cartLineIdForProduct(product, options);
    remove(id);
    toast.message(`${product.name} removed`, {
      description: "Removed from your cart.",
    });
  };

  const wishlistToggle = (slug: string) => {
    const saved = isSlugInWishlist(wishlistItems, slug);
    toggleWishlist(slug);
    toast[saved ? "message" : "success"](saved ? "Removed from wishlist" : "Saved to wishlist", {
      description: resolveStoreProduct(slug)?.name ?? "",
    });
  };

  const saveCartLineForLater = (lineId: string) => {
    const line = useCartStore.getState().lines.find((row) => row.id === lineId);
    if (!line) return;
    useCartStore.getState().remove(lineId);
    addWishlistFromCartLine(line);
    toast.success("SAVED TO WISHLIST", {
      id: "gstore-save-for-later",
      duration: 3000,
      description: line.name,
    });
  };

  const moveWishlistItemToBag = (itemId: string) => {
    const item = wishlistItems.find((row) => row.id === itemId);
    if (!item) return;
    const product =
      resolveStoreProduct(item.slug) ?? resolveStoreProduct(item.slug.replace(/^gstore-/, ""));
    if (!product) {
      toast.error("This product is no longer available.");
      removeWishlistItem(itemId);
      return;
    }

    const missing = wishlistItemMissingOptions(product, item.options);
    if (missing.length > 0) {
      toast.message("Choose your options", {
        description: `Select ${missing.join(" and ")} on the product page before moving to your bag.`,
        action: {
          label: "View product",
          onClick: () =>
            void navigate({ to: "/gstore/product/$slug", params: { slug: product.slug } }),
        },
      });
      return;
    }

    if (isPurchaseLocked(product)) {
      toast.message("Coming soon", {
        description: `${product.name} isn’t available to purchase yet.`,
      });
      return;
    }

    if (product.stock === "sold-out") {
      toast.error(`${product.name} is sold out`, { description: "We restock most items weekly." });
      return;
    }

    const payment = productSupportsDualPayment(product)
      ? gstorePaymentMethodFromOptions(item.options)
      : undefined;

    removeWishlistItem(itemId);
    addProduct(product, item.options, item.quantity, payment);
  };

  const checkoutWishlistItem = (itemId: string) => {
    const item = wishlistItems.find((row) => row.id === itemId);
    if (!item) return;
    const product =
      resolveStoreProduct(item.slug) ?? resolveStoreProduct(item.slug.replace(/^gstore-/, ""));
    if (!product) {
      toast.error("This product is no longer available.");
      void removeWishlistItem(itemId);
      return;
    }

    const missing = wishlistItemMissingOptions(product, item.options);
    if (missing.length > 0) {
      toast.message("Choose your options", {
        description: `Select ${missing.join(" and ")} on the product page before checkout.`,
        action: {
          label: "View product",
          onClick: () =>
            void navigate({ to: "/gstore/product/$slug", params: { slug: product.slug } }),
        },
      });
      return;
    }

    if (isPurchaseLocked(product)) {
      toast.message("Coming soon", {
        description: `${product.name} isn’t available to purchase yet.`,
      });
      return;
    }

    if (product.stock === "sold-out") {
      toast.error(`${product.name} is sold out`, { description: "We restock most items weekly." });
      return;
    }

    const payment = productSupportsDualPayment(product)
      ? gstorePaymentMethodFromOptions(item.options)
      : undefined;

    void navigate({
      to: "/gstore/checkout",
      search: {
        buyNow: "1",
        slug: product.slug,
        qty: String(item.quantity),
        Size: item.options.Size || undefined,
        Colour: item.options.Colour || undefined,
        Design: item.options.Design || undefined,
        CustomDesign: item.options.CustomDesign || undefined,
        Instructions: item.options.Instructions || undefined,
        Payment: payment === "credits" ? GSTORE_PAYMENT_CREDITS : undefined,
      },
    });
  };

  const removeFromWishlist = async (itemId: string) => {
    const item = wishlistItems.find((row) => row.id === itemId);
    if (!item) return;
    const product = resolveStoreProduct(item.slug);
    try {
      await removeWishlistItem(itemId);
      toast.message("Removed from wishlist", {
        duration: 3000,
        description: product?.name ?? item.slug,
      });
    } catch {
      toast.error("Couldn’t remove this item", {
        description: "It’s still in your wishlist. Please try again.",
      });
    }
  };

  const wishlist = wishlistItems.map((entry) => entry.slug);

  return {
    addProduct,
    removeProduct,
    wishlistToggle,
    wishlist,
    wishlistItems,
    saveCartLineForLater,
    moveWishlistItemToBag,
    checkoutWishlistItem,
    removeFromWishlist,
  };
}
