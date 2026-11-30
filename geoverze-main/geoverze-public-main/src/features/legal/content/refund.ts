import { legalConfig } from "../legal-config";
import type { LegalSection } from "../types";

export const refundSections: LegalSection[] = [
  {
    id: "general-rule",
    title: "General rule",
    blocks: [
      {
        kind: "p",
        text: "GVRZE does not offer refunds or returns for change of mind, personal preference, or because you ordered the wrong size, colour, or variant. Refunds are not automatic. Every claim is reviewed.",
      },
      {
        kind: "p",
        text: "This rule does not remove remedies that applicable Indian consumer law requires, including for defective products, incorrect products, materially misdescribed products, or non-delivery where the law provides a remedy.",
      },
    ],
  },
  {
    id: "eligible-cases",
    title: "When a remedy may be available",
    blocks: [
      {
        kind: "p",
        text: "After a paid Gstore order is accepted and supplied, you may contact support if:",
      },
      {
        kind: "list",
        items: [
          "The product arrives physically damaged.",
          "The product has a manufacturing defect.",
          "The product is materially different from what you ordered.",
          "You received a different product from the one you ordered.",
          "The product was not delivered where applicable law provides a remedy.",
        ],
      },
    ],
  },
  {
    id: "damaged-claims",
    title: "Damaged product claims",
    blocks: [
      {
        kind: "p",
        text: `If you receive a damaged product, email ${legalConfig.supportEmail} with the subject line: DAMAGE CLAIM — GVRZE ORDER #[Your Order ID]. Include:`,
      },
      {
        kind: "list",
        items: [
          "Your Gstore order ID or order number.",
          "The email address and mobile number used on the order.",
          "A clear description of the damage.",
          "Photographs of the damaged product.",
          "Photographs of the outer packaging and shipping label.",
          "An unboxing video if you have one.",
        ],
      },
      {
        kind: "p",
        text: `Please report visible transit damage within ${legalConfig.defectReportWindow} so we can raise courier disputes in time. This request helps operations; it does not limit statutory consumer rights that apply for longer periods or latent defects.`,
      },
      {
        kind: "p",
        text: "Preserve the original packaging until support tells you otherwise.",
      },
    ],
  },
  {
    id: "verification",
    title: "Verification and resolution",
    blocks: [
      {
        kind: "p",
        text: "GVRZE will verify the order, review your photographs and evidence, check shipment and delivery records, and may review information with the fulfilment or courier partner where necessary. Submitting a claim does not guarantee an automatic refund or replacement.",
      },
      {
        kind: "p",
        text: "If a claim is verified and eligible under this policy and applicable law, we may offer a replacement of the affected product, a refund to the original payment method when supported, or another remedy the law requires.",
      },
    ],
  },
  {
    id: "legal-exceptions",
    title: "Mandatory consumer rights",
    blocks: [
      {
        kind: "p",
        text: "Nothing in this policy is intended to override non-waivable rights under the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020 (as amended), or other applicable Indian law. We do not refuse lawful remedies for defective, incorrect, or misdescribed goods.",
      },
    ],
  },
  {
    id: "shipping-disputes",
    title: "Courier disputes and evidence",
    blocks: [
      {
        kind: "p",
        text: "Transit damage and delivery disputes often require shipment evidence (photographs, packaging, label, and delivery timing). Our courier partner’s published guidance may refer to investigation windows for merchant claims (for example, a 72-hour investigation period in Shiprocket support materials). We use those operational timelines internally; they are not a promise that every customer claim is paid automatically.",
      },
      {
        kind: "p",
        text: "We do not represent that every shipment has Shiprocket Secure or other cargo insurance unless that coverage is confirmed for the specific shipment.",
      },
    ],
  },
  {
    id: "return-shipping",
    title: "Return shipping",
    blocks: [
      {
        kind: "p",
        text: "For a verified defective, damaged, or incorrect product, GVRZE will arrange return collection or reimburse reasonable return shipping where appropriate under the agreed resolution and applicable law. Do not send a product back before support confirms the next step unless the law requires otherwise.",
      },
    ],
  },
  {
    id: "refund-processing",
    title: "Refund processing",
    blocks: [
      {
        kind: "p",
        text: "Approved refunds are generally sent through the original payment method when Razorpay or the bank supports it. Processing time depends on the payment provider and your bank. We do not guarantee a fixed number of days on this page.",
      },
      {
        kind: "p",
        text: "Shipping charges and fees on defective, damaged, incorrect, or undelivered orders are handled according to the facts and applicable law. They are not automatically kept or automatically refunded in every case.",
      },
    ],
  },
  {
    id: "digital",
    title: "Memberships, credits, and digital services",
    blocks: [
      {
        kind: "p",
        text: "This policy focuses on physical Gstore merchandise. Membership billing, subscription renewal, cancellation at period end, and credit balances are governed by the Terms of Service and the membership flows in the product (including Razorpay when configured).",
      },
      {
        kind: "p",
        text: "Credits are platform units, not cash. Unused subscription time or credits are not automatically refundable unless applicable law or a published programme rule requires otherwise.",
      },
      {
        kind: "p",
        text: "If you believe you were charged in error for membership, charged twice, or charged without authorisation, email support with transaction references from Razorpay or your bank.",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact and disputes",
    blocks: [
      {
        kind: "p",
        text: `Refund and replacement requests: ${legalConfig.supportEmail}. If a claim is not resolved, you retain dispute routes and forums applicable law provides, including consumer remedies that cannot be waived. This policy does not select an exclusive court.`,
      },
    ],
  },
];