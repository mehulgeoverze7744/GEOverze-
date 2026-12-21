import { legalConfig } from "../legal-config";
import type { LegalSection } from "../types";

export const termsSections: LegalSection[] = [
  {
    id: "acceptance",
    title: "Agreement",
    blocks: [
      {
        kind: "p",
        text: `These Terms of Service govern use of gvrze.com and the GVRZE application (together, “GVRZE”). By creating an account or using the service you agree to these terms and the Privacy Policy. If you do not agree, do not use GVRZE.`,
      },
    ],
  },
  {
    id: "eligibility",
    title: "Accounts and eligibility",
    blocks: [
      {
        kind: "p",
        text: "Registration may require a name, username, email address, password, and country. You must provide accurate information and keep it updated where the product allows. You are responsible for your password and activity on your account.",
      },
      {
        kind: "p",
        text: `If you suspect unauthorised access, reset your password and email ${legalConfig.supportEmail}. Prize-based competitive modes are for users who confirm they are 18 or older. Users under 18 may use educational features. We may suspend or terminate accounts for fraud, cheating, harassment, abuse, or serious breach of these terms, subject to applicable law.`,
      },
    ],
  },
  {
    id: "platform",
    title: "Platform services",
    blocks: [
      {
        kind: "p",
        text: "GVRZE includes geography quizzes (solo and multiplayer modes where available), the GVRZE Library, profiles, achievements, credits, community features where enabled, membership plans, and Gstore.",
      },
      {
        kind: "p",
        text: "Some areas may be marked coming soon or limited by plan tier. Features can change, pause for maintenance, or be discontinued. Where paid access is withdrawn, we handle it under the contract that applied and applicable law.",
      },
    ],
  },
  {
    id: "fair-play",
    title: "Fair play and prohibited conduct",
    blocks: [
      {
        kind: "p",
        text: "You must not cheat, use unauthorised automation, collude to distort results, harass others, impersonate others, hack or probe systems without permission, or abuse credits, rewards, or promotions.",
      },
      {
        kind: "p",
        text: "We may review activity and take proportionate action, including adjusting scores or restricting access.",
      },
    ],
  },
  {
    id: "membership",
    title: "Membership plans and billing",
    blocks: [
      {
        kind: "p",
        text: "Explorer is the free tier. Basic, Pro, and Advance are paid tiers with monthly and annual billing intervals and benefits described on the pricing pages. Prices and totals are shown at checkout before payment.",
      },
      {
        kind: "p",
        text: "Paid membership checkout uses Razorpay when Razorpay is configured in the environment. A test or mock payment mode may be enabled in non-production or test configurations; when active, no real charge is taken. Subscriptions renew according to the interval you select unless you cancel renewal as provided in the product.",
      },
      {
        kind: "p",
        text: "Cancellation at period end and related billing actions are processed through the membership and billing flows backed by our database and Razorpay (or mock flows in test mode). Cancelling renewal does not by itself refund a period already paid except where the Refund & Replacement Policy or applicable law requires it.",
      },
    ],
  },
  {
    id: "credits",
    title: "Credits and rewards",
    blocks: [
      {
        kind: "p",
        text: "Credits are units inside GVRZE. They are not legal tender, not a bank balance, and not withdrawable as cash unless a published programme expressly provides otherwise. Credit earning, rollover, and redemption rules are shown in the product for your plan.",
      },
      {
        kind: "p",
        text: "Rewards and redemptions depend on availability and programme rules. Promotional artwork is not a guarantee of a specific prize.",
      },
    ],
  },
  {
    id: "gstore",
    title: "Gstore",
    blocks: [
      {
        kind: "p",
        text: "Gstore sells physical merchandise and certain credit-priced items as described on each product page. Variants (such as size and colour) must be selected before purchase. Prices and totals are calculated server-side and shown before payment. The amount due is the product subtotal plus any shipping charges shown at checkout.",
      },
      {
        kind: "p",
        text: "Checkout requires an Indian delivery address. Fulfilment and tracking use Shiprocket when a shipment is created. Cash on Delivery is not available today (it may be shown as coming soon). Payment is through Razorpay when enabled.",
      },
      {
        kind: "p",
        text: "Change-of-mind returns are not offered. Defective, damaged, incorrect, or misdescribed goods are handled under the Refund & Replacement Policy and mandatory consumer law.",
      },
    ],
  },
  {
    id: "community",
    title: "Community and user content",
    blocks: [
      {
        kind: "p",
        text: "Where community features are open, you must not post unlawful, abusive, infringing, or spam content. You retain rights in content you submit and grant GVRZE a licence to host, display, store, and moderate that content to operate the service.",
      },
    ],
  },
  {
    id: "intellectual-property",
    title: "Intellectual property",
    blocks: [
      {
        kind: "p",
        text: "GVRZE’s name, branding, interface, original designs, and software are owned by the operator or licensors. Geographic facts are not claimed as exclusive property. You may not copy the product for unauthorised commercial use, misuse our marks, or reverse engineer except where law permits.",
      },
    ],
  },
  {
    id: "liability",
    title: "Disclaimer and liability",
    blocks: [
      {
        kind: "p",
        text: "The Disclaimer explains how educational content, availability, and third-party dependencies should be understood. Liability that applicable law does not allow to be excluded is not excluded.",
      },
    ],
  },
  {
    id: "law",
    title: "Governing law and disputes",
    blocks: [
      {
        kind: "p",
        text: `These terms are governed by the laws of ${legalConfig.governingLaw}, without removing consumer forums and remedies that applicable law gives you elsewhere. We do not name an exclusive court or arbitration unless separately agreed in writing.`,
      },
    ],
  },
  {
    id: "grievance",
    title: "Grievances and legal notices",
    blocks: [
      {
        kind: "p",
        text: `Consumer and order grievances: ${legalConfig.supportEmail}. We aim to acknowledge genuine grievances and resolve them within a reasonable time, consistent with the Consumer Protection (E-Commerce) Rules, 2020 where applicable. Privacy grievances are handled under the Privacy Policy.`,
      },
    ],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    blocks: [
      {
        kind: "p",
        text: "We post material changes on this page with an updated last-updated date. Changes apply from that date except where law requires notice or fresh acceptance. Changes do not rewrite terms for completed orders unless the law allows.",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    blocks: [
      {
        kind: "p",
        text: `Questions about these terms: ${legalConfig.supportEmail}. ${legalConfig.entityName ? `Operator: ${legalConfig.entityName}.` : "The registered legal entity name is not yet published on this page."} ${legalConfig.address ? `Address: ${legalConfig.address}.` : "A registered business address is not yet published on this page."}`,
      },
    ],
  },
];