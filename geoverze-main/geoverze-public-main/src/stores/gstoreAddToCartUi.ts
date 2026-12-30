import { create } from "zustand";

import type { GstorePaymentMethod } from "@/features/store/lib/gstoreDualPricing";

export type GstoreSizeModalRequest = {
  slug: string;
  quantity: number;
  hybridPayment?: GstorePaymentMethod;
  extraOptions: Record<string, string>;
};

export type GstoreAddedToCartNotice = {
  slug: string;
  name: string;
  image: string;
  size: string;
  quantity: number;
  priceLabel: string;
};

type GstoreAddToCartUiState = {
  sizeModal: GstoreSizeModalRequest | null;
  notice: GstoreAddedToCartNotice | null;
  submitting: boolean;
  openSizeModal: (request: GstoreSizeModalRequest) => void;
  closeSizeModal: () => void;
  setSubmitting: (value: boolean) => void;
  showAddedNotice: (notice: GstoreAddedToCartNotice) => void;
  hideAddedNotice: () => void;
};

export const useGstoreAddToCartUi = create<GstoreAddToCartUiState>((set) => ({
  sizeModal: null,
  notice: null,
  submitting: false,
  openSizeModal: (request) => set({ sizeModal: request, submitting: false }),
  closeSizeModal: () => set({ sizeModal: null, submitting: false }),
  setSubmitting: (value) => set({ submitting: value }),
  showAddedNotice: (notice) => set({ notice, sizeModal: null, submitting: false }),
  hideAddedNotice: () => set({ notice: null }),
}));
