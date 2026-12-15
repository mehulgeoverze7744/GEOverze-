import { cn } from "@/lib/utils";

/** Shared light-theme tokens for GeoSus UI (matches gvrze.com play surfaces). */
export const geosus = {
  page: "bg-[#F5F6F7]",
  card: "rounded-2xl border border-[#E5E7EB] bg-white shadow-sm",
  cardLg: "rounded-[1.35rem] border border-[#E5E7EB] bg-white shadow-sm",
  text: "text-[#171717]",
  muted: "text-[#667085]",
  label: "text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#667085]",
  link: "inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#2563EB] transition-colors hover:text-[#1D4ED8]",
  chip:
    "inline-flex rounded-full border border-[#2563EB]/25 bg-[#2563EB]/10 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[#2563EB]",
  iconTile: "grid h-12 w-12 place-items-center rounded-xl border border-[#E5E7EB] bg-[#F5F6F7]",
  successBg: "border-[#16A34A]/30 bg-[#F0FDF4]",
  errorBg: "border-[#DC2626]/25 bg-[#FEF2F2]",
  selectActive: "border-[#2563EB]/40 bg-[#2563EB]/8 ring-1 ring-[#2563EB]/20",
  selectIdle:
    "border-[#E5E7EB] bg-white text-[#667085] hover:border-[#2563EB]/25 hover:bg-[#F5F6F7]",
} as const;

export function geosusCard(className?: string) {
  return cn(geosus.card, className);
}

export function geosusPanel(className?: string) {
  return cn(geosus.card, "p-5", className);
}