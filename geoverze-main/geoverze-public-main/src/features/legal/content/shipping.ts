import { legalConfig } from "../legal-config";
import type { LegalSection } from "../types";

export const shippingSections: LegalSection[] = [
  {
    id: "scope",
    title: "Scope",
    blocks: [
      {
        kind: "p",
        text: "This Shipping Policy applies to physical products sold through Gstore on gvrze.com, including apparel, accessories, and other merchandise that requires courier delivery.",
      },
      {
        kind: "p",
        text: "Digital goods, membership access, library content, credits, and quiz play are not physically shipped. Their terms are in the Terms of Service and related policies.",
      },
    ],
  },
  {
    id: "availability",
    title: "Shipping availability — India only",
    blocks: [
      {
        kind: "callout",
        text: "Free Deliveries PAN India",
      },
      {
        kind: "p",
        text: "GVRZE currently delivers within India only. International shipping is not available at this time.",
      },
      {
        kind: "p",
        text: "Whether we can deliver to your address depends on your PIN code, the courier’s serviceability, and operational conditions at the time of shipment. Checkout displays India as the delivery country and requires a valid Indian delivery address.",
      },
    ],
  },
  {
    id: "processing",
    title: "Order processing",
    blocks: [
      {
        kind: "p",
        text: "A physical order is processed after successful payment and order acceptance. Processing is the period between acceptance and handover of the parcel to a courier. Transit time begins after that handover.",
      },
      {
        kind: "p",
        text: "Shipment creation, courier pickup, and dispatch are subject to product availability, warehouse operations, and courier capacity. Order and shipment status can be viewed through your order confirmation, order lookup (where provided), and account order history.",
      },
      {
        kind: "p",
        text: "We do not guarantee a fixed number of processing days on this page. Any delivery estimate shown in checkout or on a product page is an estimate only, not a guaranteed delivery date.",
      },
    ],
  },
  {
    id: "charges",
    title: "Shipping charges",
    blocks: [
      {
        kind: "p",
        text: "Shipping charges, if any, are shown in Gstore checkout before you pay. Standard delivery may be shown as free for eligible physical orders under the rates configured in the store; express delivery may carry a separate surcharge in INR. The amount due is the product subtotal plus those shipping charges.",
      },
      {
        kind: "p",
        text: "Do not rely on informal marketing copy for shipping fees. The checkout breakdown before payment is the authoritative display for your order.",
      },
    ],
  },
  {
    id: "shiprocket",
    title: "Shiprocket fulfilment and tracking",
    blocks: [
      {
        kind: "p",
        text: "GVRZE uses Shiprocket for shipping fulfilment and tracking on physical Gstore orders when a shipment is created. Typical lifecycle stages include shipment creation, courier assignment, AWB generation, pickup, in-transit updates, out-for-delivery, delivered status, delayed movement, failed delivery attempts, and Return to Origin (RTO) where the courier cannot complete delivery.",
      },
      {
        kind: "p",
        text: "When available, tracking information and status updates are shown on your order. Tracking depends on the courier sharing events with Shiprocket and on network delays outside our control.",
      },
      {
        kind: "p",
        text: "Delivery timing depends on destination PIN code, courier serviceability, weather, holidays, and operational conditions. Estimates in the product or checkout are not binding guarantees.",
      },
    ],
  },
  {
    id: "addresses",
    title: "Address accuracy and failed delivery",
    blocks: [
      {
        kind: "p",
        text: "You are responsible for accurate delivery details: recipient name, address lines, city, state, and PIN code, and a reachable mobile number. Incorrect or incomplete details can cause delay, failed delivery, RTO, or extra charges where the law allows passing reasonable costs to the customer.",
      },
      {
        kind: "p",
        text: "If you spot an error before the parcel is handed to the courier, contact support immediately with your order number. After handover, corrections depend on the courier. Failed delivery or RTO may require a replacement shipment or another step under the Refund & Replacement Policy and applicable law.",
      },
    ],
  },
  {
    id: "damaged",
    title: "Damaged shipments",
    blocks: [
      {
        kind: "p",
        text: "If packaging or the product is visibly damaged in transit, photograph the outer packaging, the shipping label, the damaged product, and any visible tampering. Email the evidence to support@gvrze.com and follow the Refund & Replacement Policy. Keep the packaging where you reasonably can until the claim is reviewed.",
      },
    ],
  },
  {
    id: "lost",
    title: "Lost or delayed shipments",
    blocks: [
      {
        kind: "p",
        text: `If a dispatched shipment appears lost or unreasonably delayed, email ${legalConfig.supportEmail} with your order number. We review fulfilment and courier records and tell you what remedy may apply under the Refund & Replacement Policy and applicable law.`,
      },
    ],
  },
  {
    id: "cod",
    title: "Cash on Delivery",
    blocks: [
      {
        kind: "p",
        text: "Cash on Delivery (COD) is not available today. Checkout may display COD as coming soon. Gstore orders currently require prepaid payment through Razorpay when payments are enabled.",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    blocks: [
      {
        kind: "p",
        text: `Shipping questions and complaints: ${legalConfig.supportEmail}. ${legalConfig.supportPhone ? `Phone: ${legalConfig.supportPhone}.` : "No customer-support telephone number is published on the website."}`,
      },
    ],
  },
];