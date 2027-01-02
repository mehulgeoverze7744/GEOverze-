import type { Product } from "../data/products.ts";
import { storefrontTeeById } from "./storefront-product-data.ts";

/** Compact specification chips for the product quick-view modal. */
export function gstoreQuickViewSpecChips(product: Product): string[] {
  const fromSpecs = chipsFromProductSpecs(product);
  if (fromSpecs.length > 0) return fromSpecs;

  const tee = storefrontTeeById(product.slug);
  const texts = tee?.highlights ?? product.features ?? [];
  const chips: string[] = [];

  const gsm = pickGsmLabel(texts, product);
  if (gsm) chips.push(gsm);

  const fabric = pickFabricLabel(texts);
  if (fabric) chips.push(fabric);

  const fit = pickFitLabel(texts, product);
  if (fit) chips.push(fit);

  return chips;
}

function chipsFromProductSpecs(product: Product): string[] {
  if (!product.specs.length) return [];

  const chips: string[] = [];
  const byLabel = new Map(product.specs.map((row) => [row.label.toLowerCase(), row.value]));

  const weight = byLabel.get("weight") ?? byLabel.get("gsm");
  if (weight) {
    chips.push(/\d+\s*gsm/i.test(weight) ? weight.replace(/\s*gsm/i, " GSM") : weight);
  }

  const material = byLabel.get("material") ?? byLabel.get("fabric");
  if (material) chips.push(material);

  const fit = byLabel.get("fit");
  if (fit) chips.push(fit.includes("Fit") ? fit : `${fit} Fit`);

  return chips;
}

function pickGsmLabel(texts: readonly string[], product: Product): string | null {
  const weightSpec = product.specs.find((row) =>
    /weight|gsm/i.test(row.label),
  );
  if (weightSpec) {
    const value = weightSpec.value.trim();
    if (/\d+\s*gsm/i.test(value)) {
      return value.replace(/(\d+)\s*gsm/i, "$1 GSM");
    }
    return value;
  }
  for (const line of texts) {
    const match = line.match(/(\d+)\s*GSM/i);
    if (match) return `${match[1]} GSM`;
  }
  return null;
}

function pickFabricLabel(texts: readonly string[]): string | null {
  for (const line of texts) {
    if (/100%\s*cotton/i.test(line)) return "100% Cotton";
    if (/80%\s*cotton/i.test(line) && /polyester/i.test(line)) {
      return "80% Cotton / 20% Polyester";
    }
    if (/premium cotton/i.test(line)) return "Premium Cotton";
  }
  return null;
}

function pickFitLabel(texts: readonly string[], product: Product): string | null {
  const fitSpec = product.specs.find((row) => row.label.toLowerCase() === "fit");
  if (fitSpec) {
    const value = fitSpec.value.trim();
    return /fit$/i.test(value) ? value : `${value} Fit`;
  }
  for (const line of texts) {
    if (/oversized/i.test(line)) return "Oversized Fit";
    if (/relaxed silhouette/i.test(line)) return "Relaxed Fit";
  }
  return null;
}