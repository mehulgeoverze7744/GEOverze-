/** Shared shopper actions: add to cart, wishlist. Credit rewards use useCreditPurchase. */
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { useCartStore } from "@/stores/cartStore";
import { useStoreStore } from "@/stores/storeStore";

import { isPurchaseLocked, type Product } from "../data/products";
import { cartLineIdForProduct, defaultOptions, toCartLine } from "./cart";
import { resolveStoreProduct } from "./resolveStoreProduct";
import { isProductionRewardSlug } from "./rewards";
import {
  productSupportsDualPayment,
  toGstoreDualPaymentCartLine,
  type GstorePaymentMethod,
} from "./gstoreDualPricing";

export function useStoreActions() {
  const add = useCartStore((s) => s.add);
  const remove = useCartStore((s) => s.remove);
  const toggleWishlist = useStoreStore((s) => s.toggleWishlist);
  const wishlist = useStoreStore((s) => s.wishlist);
  const navigate = useNavigate();

  const addProduct = (
    product: Product,
    options?: Record<string, string>,
    quantity = 1,
    hybridPayment?: GstorePaymentMethod,
  ) => {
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

    if (product.price === null && isProductionRewardSlug(product.slug)) {
      toast.message("Claim from the product page", {
        description: "Credit rewards are claimed instantly — not through the demo checkout.",
        action: {
          label: "View item",
          onClick: () =>
            void navigate({ to: "/gstore/product/$slug", params: { slug: product.slug } }),
        },
      });
      return;
    }

    const line = productSupportsDualPayment(product)
      ? toGstoreDualPaymentCartLine(
          product,
          options ?? defaultOptions(product),
          quantity,
          hybridPayment ?? "inr",
        )
      : toCartLine(product, options ?? defaultOptions(product), quantity);

    add(line);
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
          const path =
            typeof window !== "undefined" ? window.location.pathname : "";
          if (
            path.startsWith("/gstore") &&
            !path.startsWith("/gstore/checkout")
          ) {
            useCartStore.getState().setCartDrawerOpen(true);
          } else {
            void navigate({ to: "/gstore/cart" });
          }
        },
      },
    });
  };

  const removeProduct = (product: Product, options?: Record<string, string>) => {
    const id = cartLineIdForProduct(product, options);
    remove(id);
    toast.message(`${product.name} removed`, {
      description: "Removed from your cart.",
    });
  };

  const wishlistToggle = (slug: string) => {
    const saved = wishlist.includes(slug);
    toggleWishlist(slug);
    toast[saved ? "message" : "success"](saved ? "Removed from wishlist" : "Saved to wishlist", {
      description: resolveStoreProduct(slug)?.name ?? "",
    });
  };

  return { addProduct, removeProduct, wishlistToggle, wishlist };
}
